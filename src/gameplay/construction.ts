import type { PlacedBuilding, SaveData } from '../../shared/save';
import { WAREHOUSE_CAPACITY } from '../config/buildingLevels';
import { BUILD_XP_MAX, BUILD_XP_PER_COIN, STORAGE } from '../config/production';
import { BUILDINGS, type BuildingId } from '../data/buildings';
import { addCoins, addXp } from './economy';
import { workMs } from './friendship';
import { levelFromXp } from './progression';
import { atLevel, buildingLevel } from './renovation';

export type BuildRefusal = 'unknown' | 'level' | 'coins' | 'duplicate' | 'occupied';

export const findBuilding = (save: SaveData, buildingId: BuildingId): PlacedBuilding | undefined =>
  save.buildings.find((b) => b.buildingId === buildingId);

export const isBuilt = (save: SaveData, buildingId: BuildingId, now: number): boolean => {
  const placed = findBuilding(save, buildingId);
  return !!placed && now >= placed.readyAt;
};

export function canBuild(save: SaveData, buildingId: string): BuildRefusal | null {
  const definition = BUILDINGS.find((b) => b.id === buildingId);
  if (!definition) return 'unknown';
  if (findBuilding(save, definition.id)) return 'duplicate';
  if (levelFromXp(save.player.totalXp).level < definition.minLevel) return 'level';
  return save.player.coins < definition.cost ? 'coins' : null;
}

/** `lots` são os terrenos existentes no mapa. */
export function build(
  save: SaveData,
  buildingId: string,
  lotId: string,
  now: number,
  lots: readonly string[],
): { save: SaveData; refusal: BuildRefusal | null } {
  let refusal = canBuild(save, buildingId);
  if (!refusal && (!lots.includes(lotId) || save.buildings.some((b) => b.lotId === lotId))) refusal = 'occupied';
  if (refusal) return { save, refusal };
  const definition = BUILDINGS.find((b) => b.id === buildingId)!;
  const placed: PlacedBuilding = { buildingId, lotId, readyAt: now + workMs(save, definition.buildSeconds), job: null };
  const paid = addXp(addCoins(save, -definition.cost), Math.min(BUILD_XP_MAX, Math.round(definition.cost * BUILD_XP_PER_COIN)));
  return { save: { ...paid, buildings: [...paid.buildings, placed] }, refusal: null };
}

export const stockCount = (save: SaveData): number => Object.values(save.inventory).reduce((sum, n) => sum + n, 0);

export function storageCapacity(save: SaveData, now: number): number {
  const level = buildingLevel(save, 'warehouse', now);
  return level ? atLevel(WAREHOUSE_CAPACITY, level) : STORAGE.base;
}

/** Com o estoque cheio não se pesca nem se recolhe expedição; nada é perdido. */
export const isStorageFull = (save: SaveData, now: number): boolean => stockCount(save) >= storageCapacity(save, now);
