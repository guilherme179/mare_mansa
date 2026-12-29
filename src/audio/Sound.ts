/** A música é sintetizada; mar, gaivotas e efeitos são gravações de domínio público. */
import { AUDIO, EFFECTS, GULL_CALLS, SAMPLES, type Cut, type SampleName } from '../config/audio';
import { BARS, MELODIES } from './music';

export type Channel = 'music' | 'effects';
export type Effect = keyof typeof EFFECTS | 'reel';

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
const between = ([min, max]: readonly [number, number]): number => min + Math.random() * (max - min);

function loadPrefs(): Record<Channel, boolean> {
  try {
    const saved = JSON.parse(localStorage.getItem(AUDIO.storageKey) ?? '{}') as Partial<Record<Channel, boolean>>;
    return { music: saved.music !== false, effects: saved.effects !== false };
  } catch {
    return { music: true, effects: true };
  }
}

export class Sound {
  private context: AudioContext | null = null;
  private buses!: Record<Channel, GainNode>;
  private meter!: AnalyserNode;
  private reverb!: ConvolverNode;
  private readonly samples = new Map<SampleName, AudioBuffer>();
  private reelGain: GainNode | null = null;
  private readonly prefs = loadPrefs();
  private bar = 0;
  private nextBarAt = 0;
  private nextSeaAt = 0;
  private nextGullAt = 0;

  constructor() {
    // Navegadores só liberam áudio depois de um gesto da pessoa.
    for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, () => this.unlock(), { capture: true });
    document.addEventListener('visibilitychange', () => {
      void (document.hidden ? this.context?.suspend() : this.context?.resume());
    });
  }

  isOn(channel: Channel): boolean {
    return this.prefs[channel];
  }

  toggle(channel: Channel): boolean {
    this.prefs[channel] = !this.prefs[channel];
    try {
      localStorage.setItem(AUDIO.storageKey, JSON.stringify(this.prefs));
    } catch {
      // Sem armazenamento, a escolha vale só até fechar a página.
    }
    if (this.context) {
      const value = this.prefs[channel] ? AUDIO[channel] : 0;
      this.buses[channel].gain.setTargetAtTime(value, this.context.currentTime, 0.08);
    }
    return this.prefs[channel];
  }

  /** Volume instantâneo da saída, para os testes. */
  level(): number {
    if (!this.context) return 0;
    const samples = new Float32Array(this.meter.fftSize);
    this.meter.getFloatTimeDomainData(samples);
    return samples.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
  }

  get running(): boolean {
    return this.context?.state === 'running';
  }

  /** Quantas gravações já foram decodificadas, para os testes. */
  get loaded(): number {
    return this.samples.size;
  }

  play(effect: Effect): void {
    if (!this.running || !this.prefs.effects) return;
    if (effect === 'reel') this.reel();
    else for (const cut of EFFECTS[effect]) this.sample(cut);
  }

  private unlock(): void {
    if (this.context) {
      if (this.context.state === 'suspended' && !document.hidden) void this.context.resume();
      return;
    }
    const context = new AudioContext();
    this.context = context;
    const master = context.createGain();
    master.gain.value = AUDIO.master;
    this.meter = context.createAnalyser();
    master.connect(this.meter).connect(context.destination);
    this.buses = { music: context.createGain(), effects: context.createGain() };
    for (const channel of ['music', 'effects'] as const) {
      this.buses[channel].connect(master);
      this.buses[channel].gain.value = this.prefs[channel] ? AUDIO[channel] : 0;
    }
    this.reverb = this.createReverb();
    this.startBinaural();
    this.nextBarAt = context.currentTime + 0.3;
    this.nextGullAt = context.currentTime + 6;
    void this.load();
    window.setInterval(() => this.schedule(), 250);
    this.schedule();
  }

  private async load(): Promise<void> {
    await Promise.all(
      SAMPLES.map(async (name) => {
        try {
          const response = await fetch(`${import.meta.env.BASE_URL}sounds/${name}.mp3`);
          if (!response.ok) throw new Error(String(response.status));
          this.samples.set(name, await this.context!.decodeAudioData(await response.arrayBuffer()));
        } catch (error) {
          // Sem um som o jogo continua; o resto toca normalmente.
          console.warn(`Som indisponível: ${name}`, error);
        }
      }),
    );
  }

  /** Toca um trecho de uma gravação, com entrada e saída suaves. */
  private sample({ sample, from = 0, length, volume, delay = 0 }: Cut, output: AudioNode = this.buses.effects, fade = 0.02): void {
    const context = this.context!;
    const buffer = this.samples.get(sample);
    if (!buffer) return;
    const start = context.currentTime + delay;
    const duration = Math.min(length ?? buffer.duration, buffer.duration - from);
    const fadeIn = Math.min(fade, duration / 3);
    const fadeOut = Math.min(Math.max(fade, 0.08), duration / 3);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + fadeIn);
    gain.gain.setValueAtTime(volume, start + duration - fadeOut);
    gain.gain.linearRampToValueAtTime(0, start + duration);
    source.connect(gain).connect(output);
    source.start(start, from, duration);
  }

  /** O molinete gira só enquanto for chamado: cada chamada adia o silêncio. */
  private reel(): void {
    const context = this.context!;
    const buffer = this.samples.get('molinete');
    if (!buffer) return;
    if (!this.reelGain) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = 1;
      source.loopEnd = buffer.duration - 0.5;
      this.reelGain = context.createGain();
      this.reelGain.gain.value = 0;
      source.connect(this.reelGain).connect(this.buses.effects);
      source.start(0, 1);
    }
    const { gain } = this.reelGain;
    const now = context.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(AUDIO.reel, now, 0.03);
    gain.setTargetAtTime(0, now + 0.15, 0.05);
  }

  private gull(): void {
    const context = this.context!;
    const pan = context.createStereoPanner();
    pan.pan.value = Math.random() * 1.4 - 0.7;
    pan.connect(this.buses.effects);
    const from = GULL_CALLS[Math.floor(Math.random() * GULL_CALLS.length)]!;
    this.sample({ sample: 'gaivotas', from, length: 4.5, volume: AUDIO.gulls }, pan, 0.6);
  }

  /** Eco suave de sala para a música, gerado a partir de ruído que se apaga. */
  private createReverb(): ConvolverNode {
    const context = this.context!;
    const length = context.sampleRate * 2.8;
    const impulse = context.createBuffer(2, length, context.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    }
    const reverb = context.createConvolver();
    reverb.buffer = impulse;
    reverb.connect(this.buses.music);
    return reverb;
  }

  private startBinaural(): void {
    const context = this.context!;
    const { base, beat, volume } = AUDIO.binaural;
    for (const [freq, side] of [[base, -1], [base + beat, 1]] as const) {
      const oscillator = context.createOscillator();
      oscillator.frequency.value = freq;
      const gain = context.createGain();
      gain.gain.value = volume;
      const pan = context.createStereoPanner();
      pan.pan.value = side;
      oscillator.connect(gain).connect(pan).connect(this.buses.music);
      oscillator.start();
    }
  }

  /** Nota de instrumento: fundamental mais um harmônico que some antes, com eco. */
  private note(midi: number, at: number, length: number, volume: number, attack = 0.012): void {
    const context = this.context!;
    const start = context.currentTime + at;
    for (const [ratio, share, decay] of [[1, 1, 1], [2, 0.22, 0.45]] as const) {
      const oscillator = context.createOscillator();
      oscillator.frequency.value = hz(midi) * ratio;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume * share, start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length * decay);
      oscillator.connect(gain);
      gain.connect(this.buses.music);
      gain.connect(this.reverb);
      oscillator.start(start);
      oscillator.stop(start + length + 0.05);
    }
  }

  private playBar(at: number): void {
    const beat = 60 / AUDIO.beatsPerMinute;
    const index = this.bar % BARS.length;
    const { bass, chord } = BARS[index]!;
    // Três voltas com formas diferentes: melodia calma, melodia aguda e só o dedilhado.
    const melody = MELODIES[Math.floor(this.bar / BARS.length) % 3];
    this.note(bass + 12, at, beat * 4, 0.12, 0.05);
    for (const midi of chord.slice(0, 3)) this.note(midi, at, beat * 4.6, 0.035, 1.1);
    [0, 1, 2, 3, 2, 1].forEach((n, i) => this.note(chord[n]!, at + i * beat * 0.66, beat * 2, 0.045));
    for (const [when, midi] of melody?.[index] ?? []) this.note(midi, at + when * beat, beat * 2.4, 0.11);
    this.bar++;
  }

  /** Agenda música, mar e gaivotas um pouco antes da hora. */
  private schedule(): void {
    const context = this.context!;
    if (context.state !== 'running') return;
    const now = context.currentTime;
    if (now + 0.5 >= this.nextBarAt) {
      this.playBar(Math.max(0, this.nextBarAt - now));
      this.nextBarAt = Math.max(now, this.nextBarAt) + (60 / AUDIO.beatsPerMinute) * 4;
    }
    // O mar é uma gravação repetida, com uma passada entrando enquanto a anterior sai.
    const sea = this.samples.get('mar');
    if (sea && now + 0.5 >= this.nextSeaAt) {
      const delay = Math.max(0, this.nextSeaAt - now);
      this.sample({ sample: 'mar', volume: AUDIO.sea, delay }, this.buses.effects, AUDIO.seaCrossfade);
      this.nextSeaAt = now + delay + sea.duration - AUDIO.seaCrossfade;
    }
    if (now >= this.nextGullAt) {
      if (this.prefs.effects) this.gull();
      this.nextGullAt = now + between(AUDIO.gullEvery);
    }
  }
}
