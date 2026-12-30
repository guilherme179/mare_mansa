import type { Plot, SaveData } from '../../shared/save';
import { GARDEN } from '../config/garden';
import { CROPS, type CropDefinition } from '../data/crops';
import { addCoins, addXp } from './economy';
import { perk } from './friendship';
import { addToPantry } from './pantry';
import { levelFromXp } from './progression';

export const EMPTY_PLOT: Plot = { cropId: null, plantedAt: 0, readyAt: 0 };

export const cropOf = (plot: Plot): CropDefinition | undefined => CROPS.find((c) => c.id === plot.cropId);
/** Uma planta que o jogo não conhece mais conta como canteiro vazio. */
export const isEmpty = (plot: Plot): boolean => !cropOf(plot);
export const isRipe = (plot: Plot, now: number): boolean => !isEmpty(plot) && now >= plot.readyAt;

/** De 0 (recém-plantado) a 1 (pronto). */
export function growth(plot: Plot, now: number): number {
  if (isEmpty(plot)) return 0;
  const total = plot.readyAt - plot.plantedAt;
  return total <= 0 ? 1 : Math.min(1, Math.max(0, (now - plot.plantedAt) / total));
}

export const gardenOpen = (save: SaveData): boolean => levelFromXp(save.player.totalXp).level >= GARDEN.minLevel;

/** Tempo até a colheita, em ms, com a ajuda da Rosa. */
export const growMs = (save: SaveData, crop: CropDefinition): number => Math.round(crop.growSeconds * (1 - perk(save, 'rosa'))) * 1000;

/** Planta nos primeiros canteiros vazios, até onde as moedas derem. */
export function plant(save: SaveData, cropId: string, quantity: number, now: number): { save: SaveData; planted: number } {
  const crop = CROPS.find((c) => c.id === cropId);
  if (!crop || !gardenOpen(save) || levelFromXp(save.player.totalXp).level < crop.minLevel) return { save, planted: 0 };
  const count = Math.min(Math.floor(quantity), save.garden.filter(isEmpty).length, Math.floor(save.player.coins / crop.cost));
  if (!(count > 0)) return { save, planted: 0 };
  let left = count;
  const garden = save.garden.map((plot) =>
    isEmpty(plot) && left-- > 0 ? { cropId: crop.id, plantedAt: now, readyAt: now + growMs(save, crop) } : plot,
  );
  return { save: { ...addCoins(save, -crop.cost * count), garden }, planted: count };
}

export interface Harvest {
  save: SaveData;
  /** planta -> quantidade colhida */
  gathered: Record<string, number>;
  xp: number;
}

/** Colhe um canteiro, ou todos os prontos quando `index` não é informado. */
export function harvest(save: SaveData, now: number, index?: number): Harvest {
  const gathered: Record<string, number> = {};
  let xp = 0;
  let next = save;
  const garden = save.garden.map((plot, i) => {
    const crop = cropOf(plot);
    if (!crop || !isRipe(plot, now) || (index !== undefined && i !== index)) return plot;
    gathered[crop.id] = (gathered[crop.id] ?? 0) + crop.yield;
    xp += crop.xp;
    next = addToPantry(next, crop.id, crop.yield);
    return EMPTY_PLOT;
  });
  const total = Object.values(gathered).reduce((a, b) => a + b, 0);
  if (!total) return { save, gathered, xp: 0 };
  next = addXp({ ...next, garden, stats: { ...next.stats, harvested: next.stats.harvested + total } }, xp);
  return { save: next, gathered, xp };
}

/** O próximo canteiro à venda; undefined quando a horta está completa. */
export const nextPlot = (save: SaveData) => GARDEN.extraPlots[save.garden.length - GARDEN.freePlots];

export function buyPlot(save: SaveData): SaveData {
  const offer = nextPlot(save);
  if (!offer || !gardenOpen(save) || levelFromXp(save.player.totalXp).level < offer.minLevel || save.player.coins < offer.cost) return save;
  return { ...addCoins(save, -offer.cost), garden: [...save.garden, EMPTY_PLOT] };
}
