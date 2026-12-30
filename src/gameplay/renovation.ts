import type { PlacedBuilding, SaveData } from '../../shared/save';
import { MAX_BUILDING_LEVEL, RENOVATIONS, RENOVATION_SECONDS, RENOVATION_XP_PER_COIN, type Tier } from '../config/buildingLevels';
import type { BuildingId } from '../data/buildings';
import { addCoins, addXp } from './economy';
import { workMs } from './friendship';
import { levelFromXp } from './progression';

export const isRenovating = (building: PlacedBuilding, now: number): boolean => now < (building.upgradedAt ?? 0);

/** Nível em uso: durante a reforma a construção segue funcionando como antes. */
export const levelOf = (building: PlacedBuilding, now: number): number =>
  Math.max(1, (building.level ?? 1) - Number(isRenovating(building, now)));

/** Nível de uma construção da vila; 0 se ela ainda não está de pé. */
export function buildingLevel(save: SaveData, id: BuildingId, now: number): number {
  const building = save.buildings.find((b) => b.buildingId === id);
  return building && now >= building.readyAt ? levelOf(building, now) : 0;
}

/** Valor de uma tabela do nível 1 ao 4. */
export const atLevel = <T>(table: readonly T[], level: number): T => table[Math.max(1, Math.min(level, table.length)) - 1]!;

export interface Renovation extends Tier {
  /** Nível a que ela leva. */
  level: number;
  seconds: number;
}

/** A próxima reforma; null no nível máximo. */
export function nextRenovation(building: PlacedBuilding): Renovation | null {
  const level = building.level ?? 1;
  const tier = RENOVATIONS[building.buildingId as BuildingId]?.[level - 1];
  return tier && level < MAX_BUILDING_LEVEL ? { ...tier, level: level + 1, seconds: RENOVATION_SECONDS[level - 1]! } : null;
}

export function canRenovate(save: SaveData, building: PlacedBuilding, now: number): boolean {
  const next = nextRenovation(building);
  return !!next && now >= building.readyAt && !isRenovating(building, now) && levelFromXp(save.player.totalXp).level >= next.minLevel && save.player.coins >= next.cost;
}

/** Paga e agenda a reforma. Devolve o mesmo save se recusar. */
export function renovate(save: SaveData, lotId: string, now: number): SaveData {
  const building = save.buildings.find((b) => b.lotId === lotId);
  if (!building || !canRenovate(save, building, now)) return save;
  const { cost, level, seconds } = nextRenovation(building)!;
  const paid = addXp(addCoins(save, -cost), Math.round(cost * RENOVATION_XP_PER_COIN));
  return { ...paid, buildings: paid.buildings.map((b) => (b === building ? { ...b, level, upgradedAt: now + workMs(save, seconds) } : b)) };
}

/** Reformas concluídas na vila inteira. */
export const renovationCount = (save: SaveData, now: number): number => save.buildings.reduce((sum, b) => sum + levelOf(b, now) - 1, 0);
