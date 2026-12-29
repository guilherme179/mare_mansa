import { QUALITY, QUALITY_CHECK } from '../config/render';

export type QualityLevel = keyof typeof QUALITY;

const LEVELS = Object.keys(QUALITY) as QualityLevel[];

export const isQualityLevel = (value: unknown): value is QualityLevel => LEVELS.includes(value as QualityLevel);

export interface DeviceHints {
  /** O toque é a entrada principal: celular ou tablet. */
  touch: boolean;
  /** GB de memória, quando o navegador informa. */
  memoryGb?: number;
}

/** Palpite inicial, antes de medir qualquer coisa. */
export function guessQuality({ touch, memoryGb }: DeviceHints): QualityLevel {
  if (!touch) return 'alta';
  return memoryGb !== undefined && memoryGb <= QUALITY_CHECK.lowMemoryGb ? 'baixa' : 'media';
}

/** O nível lembrado só vale se for mais leve que o palpite e recente. */
export function recallQuality(guess: QualityLevel, stored: string | null, now: number): QualityLevel {
  const [level, at] = stored?.split(' ') ?? [];
  const age = now - Number(at);
  if (!isQualityLevel(level) || !(age >= 0 && age < QUALITY_CHECK.rememberDays * 86_400_000)) return guess;
  return LEVELS.indexOf(level) > LEVELS.indexOf(guess) ? level : guess;
}

/** Mede os quadros por segundo e desce um nível quando a lentidão persiste. */
export class QualityMonitor {
  private settle: number = QUALITY_CHECK.settleSeconds;
  private seconds = 0;
  private frames = 0;
  private slow = 0;

  constructor(private current: QualityLevel) {}

  get level(): QualityLevel {
    return this.current;
  }

  /** Recebe a duração de um quadro; devolve o novo nível só quando ele muda. */
  frame(dt: number): QualityLevel | null {
    const next = LEVELS[LEVELS.indexOf(this.current) + 1];
    if (!next) return null;
    if (dt > QUALITY_CHECK.maxGapSeconds) {
      this.restart();
      return null;
    }
    if (this.settle > 0) {
      this.settle -= dt;
      return null;
    }
    this.seconds += dt;
    this.frames++;
    if (this.seconds < QUALITY_CHECK.windowSeconds) return null;
    this.slow = this.frames / this.seconds < QUALITY_CHECK.minFps ? this.slow + 1 : 0;
    this.seconds = this.frames = 0;
    if (this.slow < QUALITY_CHECK.slowWindows) return null;
    this.current = next;
    this.restart();
    return next;
  }

  private restart(): void {
    this.settle = QUALITY_CHECK.settleSeconds;
    this.seconds = this.frames = this.slow = 0;
  }
}
