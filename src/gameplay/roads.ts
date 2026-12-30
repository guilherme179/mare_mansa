/** Estradas da ilha: um piso só para todas as ruas e trilhas, que melhora de uma vez. */
import type { SaveData } from '../../shared/save';
import { ROADS, ROADS_XP_PER_COIN, type RoadTier } from '../config/roads';
import { addCoins, addXp } from './economy';
import { workMs } from './friendship';
import { levelFromXp } from './progression';

export type RoadsRefusal = 'max' | 'busy' | 'level' | 'coins';

export const areRoadsBusy = (save: SaveData, now: number): boolean => now < save.roads.upgradedAt;

/** Piso em uso, de 1 a 4: durante a obra ainda vale o anterior. */
export const roadLevel = (save: SaveData, now: number): number => Math.max(1, save.roads.level - Number(areRoadsBusy(save, now)));

export const roadsOf = (save: SaveData, now: number): RoadTier => ROADS[roadLevel(save, now) - 1]!;

/** O próximo piso; null no último. */
export const nextRoads = (save: SaveData): RoadTier | null => ROADS[save.roads.level] ?? null;

export function roadsRefusal(save: SaveData, now: number): RoadsRefusal | null {
  const next = nextRoads(save);
  if (areRoadsBusy(save, now)) return 'busy';
  if (!next) return 'max';
  if (levelFromXp(save.player.totalXp).level < next.minLevel) return 'level';
  return save.player.coins < next.cost ? 'coins' : null;
}

/** Paga e começa a obra. Como as outras, termina mesmo com o jogo fechado. */
export function improveRoads(save: SaveData, now: number): { save: SaveData; refusal: RoadsRefusal | null } {
  const refusal = roadsRefusal(save, now);
  if (refusal) return { save, refusal };
  const { cost, seconds } = nextRoads(save)!;
  const paid = addXp(addCoins(save, -cost), Math.round(cost * ROADS_XP_PER_COIN));
  return { save: { ...paid, roads: { level: save.roads.level + 1, upgradedAt: now + workMs(save, seconds) } }, refusal: null };
}
