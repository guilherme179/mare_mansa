/** Volumes e ritmo do som. */
export const AUDIO = {
  storageKey: 'mare-mansa:som',
  master: 0.85,
  effects: 0.9,
  music: 0.85,
  sea: 0.48,
  /** Sobreposição, em segundos, para o mar repetir sem emenda. */
  seaCrossfade: 5,
  gulls: 0.75,
  reel: 0.6,
  beatsPerMinute: 68,
  /** Batida binaural: um tom em cada ouvido, com pequena diferença. Só funciona com fones. */
  binaural: { base: 196, beat: 6, volume: 0.022 },
  /** Intervalo entre gaivotas, em segundos. */
  gullEvery: [18, 40] as const,
};

/** Gravações em `public/sounds` (origem e licença em CREDITOS.md). */
export const SAMPLES = ['mar', 'gaivotas', 'molinete', 'lancar', 'fisgada', 'sino', 'peixe', 'escapou', 'toque', 'moedas', 'coleta', 'obra', 'sinos'] as const;
export type SampleName = (typeof SAMPLES)[number];

export interface Cut {
  sample: SampleName;
  /** Início e duração do trecho, em segundos. */
  from?: number;
  length?: number;
  volume: number;
  delay?: number;
}

/** O que toca em cada acontecimento. */
export const EFFECTS = {
  click: [{ sample: 'toque', length: 0.14, volume: 0.35 }],
  coins: [{ sample: 'moedas', volume: 1.6 }],
  build: [{ sample: 'obra', from: 0.55, length: 1.85, volume: 0.6 }],
  collect: [{ sample: 'coleta', length: 0.7, volume: 0.7 }],
  splash: [{ sample: 'lancar', length: 1.5, volume: 0.7 }],
  bite: [{ sample: 'fisgada', length: 0.9, volume: 0.9 }, { sample: 'sino', from: 0.18, length: 1.2, volume: 0.45 }],
  catch: [{ sample: 'peixe', length: 1.9, volume: 0.7 }, { sample: 'sinos', volume: 0.45, delay: 0.35 }],
  escape: [{ sample: 'escapou', length: 1.05, volume: 1.3 }],
  level: [{ sample: 'sinos', volume: 0.8 }, { sample: 'coleta', length: 0.7, volume: 0.5, delay: 0.5 }],
} satisfies Record<string, readonly Cut[]>;

/** Trechos da gravação do porto em que as gaivotas cantam. */
export const GULL_CALLS = [0.7, 4.1, 9.9] as const;
