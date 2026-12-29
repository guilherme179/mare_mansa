/** Áreas novas da ilha: pagar para limpar o mato e, depois de um tempo, usar o lugar. */
import type { SaveData } from '../../shared/save';
import { AREA_DECORATIONS, AREA_XP_PER_COIN, AREAS, type AreaId } from '../config/areas';
import { DECORATING } from '../config/decorations';
import { LAYOUT, type Lot } from '../config/world';
import { addCoins, addXp } from './economy';
import { levelFromXp } from './progression';

export type AreaRefusal = 'unknown' | 'owned' | 'level' | 'coins';

export const areaById = (id: string) => AREAS.find((a) => a.id === id);

export const isAreaOpen = (save: SaveData, id: AreaId, now: number): boolean => now >= (save.areas[id] ?? Infinity);

export const openAreas = (save: SaveData, now: number): AreaId[] => AREAS.filter((a) => isAreaOpen(save, a.id, now)).map((a) => a.id);

/** Terrenos que já existem para o jogador. */
export const availableLots = (save: SaveData, now: number): Lot[] => LAYOUT.lots.filter((l) => !l.area || isAreaOpen(save, l.area, now));

export const freeLots = (save: SaveData, now: number): Lot[] => availableLots(save, now).filter((l) => !save.buildings.some((b) => b.lotId === l.id));

/** Quanto do mato já saiu, de 0 a 1. */
export function clearing(save: SaveData, id: AreaId, now: number): number {
  const until = save.areas[id];
  if (until === undefined) return 0;
  return Math.min(1, Math.max(0, 1 - (until - now) / (areaById(id)!.clearSeconds * 1000)));
}

export function areaRefusal(save: SaveData, id: string): AreaRefusal | null {
  const area = areaById(id);
  if (!area) return 'unknown';
  if (save.areas[area.id] !== undefined) return 'owned';
  if (levelFromXp(save.player.totalXp).level < area.minLevel) return 'level';
  return save.player.coins < area.cost ? 'coins' : null;
}

/** Paga e começa a limpar. Como as obras, termina mesmo com o jogo fechado. */
export function clearArea(save: SaveData, id: string, now: number): { save: SaveData; refusal: AreaRefusal | null } {
  const refusal = areaRefusal(save, id);
  if (refusal) return { save, refusal };
  const area = areaById(id)!;
  const paid = addXp(addCoins(save, -area.cost), Math.round(area.cost * AREA_XP_PER_COIN));
  return { save: { ...paid, areas: { ...paid.areas, [area.id]: now + area.clearSeconds * 1000 } }, refusal: null };
}

/** Quantos enfeites cabem: a ilha maior aceita mais. */
export const decorationLimit = (save: SaveData, now: number): number => DECORATING.max + openAreas(save, now).length * AREA_DECORATIONS;
