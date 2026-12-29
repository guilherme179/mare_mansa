import { LEVEL_THRESHOLDS } from '../data/levels';

export interface LevelInfo {
  level: number;
  xpIntoLevel: number;
  /** XP do nível atual até o próximo; 0 no nível máximo. */
  xpForNext: number;
  ratio: number;
}

export function levelFromXp(totalXp: number, thresholds: readonly number[] = LEVEL_THRESHOLDS): LevelInfo {
  let index = 0;
  while (index + 1 < thresholds.length && totalXp >= thresholds[index + 1]!) index++;
  const floor = thresholds[index]!;
  const next = thresholds[index + 1];
  const xpIntoLevel = totalXp - floor;
  const xpForNext = next === undefined ? 0 : next - floor;
  return { level: index + 1, xpIntoLevel, xpForNext, ratio: xpForNext ? xpIntoLevel / xpForNext : 1 };
}
