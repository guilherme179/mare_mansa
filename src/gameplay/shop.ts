import type { SaveData } from '../../shared/save';
import { BAITS, type BaitDefinition } from '../data/baits';
import { addCoins } from './economy';
import { levelFromXp } from './progression';

export const activeBait = (save: SaveData): BaitDefinition | null =>
  BAITS.find((b) => b.id === save.activeBait && (save.baits[b.id] ?? 0) > 0) ?? null;

export function buyBait(save: SaveData, id: string): SaveData {
  const bait = BAITS.find((b) => b.id === id);
  if (!bait || save.player.coins < bait.cost || levelFromXp(save.player.totalXp).level < bait.minLevel) return save;
  const baits = { ...save.baits, [id]: (save.baits[id] ?? 0) + bait.pack };
  // A primeira compra já vai para o anzol.
  return { ...addCoins(save, -bait.cost), baits, activeBait: activeBait(save)?.id ?? id };
}

export function selectBait(save: SaveData, id: string | null): SaveData {
  if (id !== null && !(save.baits[id] ?? 0)) return save;
  return { ...save, activeBait: id };
}

/** Gasta uma unidade da isca em uso. */
export function consumeBait(save: SaveData): SaveData {
  const bait = activeBait(save);
  if (!bait) return save;
  const left = save.baits[bait.id]! - 1;
  return { ...save, baits: { ...save.baits, [bait.id]: left }, activeBait: left > 0 ? bait.id : null };
}
