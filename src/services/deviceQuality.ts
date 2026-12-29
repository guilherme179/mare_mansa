import { guessQuality, recallQuality, type QualityLevel } from '../render/quality';

const KEY = 'mare-mansa:qualidade';

/** Palpite pelo tipo de aparelho, ou o nível medido aqui há poucos dias. */
export function startingQuality(): QualityLevel {
  const guess = guessQuality({
    touch: window.matchMedia('(pointer: coarse)').matches,
    memoryGb: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
  });
  try {
    return recallQuality(guess, window.localStorage.getItem(KEY), Date.now());
  } catch {
    return guess; // armazenamento bloqueado
  }
}

/** Quem volta não precisa passar pela lentidão de novo. Fica fora do save. */
export function rememberQuality(level: QualityLevel): void {
  try {
    window.localStorage.setItem(KEY, `${level} ${Date.now()}`);
  } catch {
    // armazenamento bloqueado: mede de novo na próxima visita
  }
}
