import type { PlacedBuilding, SaveData } from '../../shared/save';
import { BATCH_SIZES } from '../config/buildingLevels';
import { RECIPES } from '../data/recipes';
import { addItem, addXp } from './economy';
import { itemKey, parseItem } from './items';
import { atLevel, levelOf } from './renovation';

const replace = (save: SaveData, building: PlacedBuilding): SaveData => ({
  ...save,
  buildings: save.buildings.map((b) => (b.lotId === building.lotId ? building : b)),
});

/** Quantos peixes cabem de uma vez. */
export const batchSize = (building: PlacedBuilding, now: number): number => atLevel(BATCH_SIZES, levelOf(building, now));

/** Consome peixe fresco e agenda o produto. Devolve o mesmo save se recusar. */
export function startJob(save: SaveData, lotId: string, inputKey: string, quantity: number, now: number): SaveData {
  const building = save.buildings.find((b) => b.lotId === lotId);
  const recipe = RECIPES.find((r) => r.buildingId === building?.buildingId);
  const item = parseItem(inputKey);
  if (!building || !recipe || building.job || now < building.readyAt || item?.form !== 'fresco') return save;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > batchSize(building, now) || (save.inventory[inputKey] ?? 0) < quantity) {
    return save;
  }
  const job = {
    output: itemKey(item.species.id, item.quality, recipe.output),
    quantity,
    endsAt: now + quantity * recipe.secondsPerUnit * 1000,
  };
  return replace(addItem(save, inputKey, -quantity), { ...building, job });
}

export function collectJob(save: SaveData, lotId: string, now: number): { save: SaveData; quantity: number; xp: number } {
  const building = save.buildings.find((b) => b.lotId === lotId);
  const job = building?.job;
  const recipe = RECIPES.find((r) => r.buildingId === building?.buildingId);
  if (!building || !job || !recipe || now < job.endsAt) return { save, quantity: 0, xp: 0 };
  const xp = job.quantity * recipe.xpPerUnit;
  const next = addXp(addItem(replace(save, { ...building, job: null }), job.output, job.quantity), xp);
  const stats = { ...next.stats, produced: next.stats.produced + job.quantity };
  return { save: { ...next, stats }, quantity: job.quantity, xp };
}
