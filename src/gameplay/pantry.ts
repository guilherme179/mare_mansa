import type { SaveData } from '../../shared/save';
import { COINS_PER_XP } from '../config/fishing';
import { CROPS, type CropDefinition } from '../data/crops';
import { DISHES, type DishDefinition } from '../data/dishes';
import { HONEY, type HoneyDefinition } from '../data/honey';
import { addCoins, addXp } from './economy';

/** A despensa guarda colheitas e pratos, sem disputar espaço com os peixes. */
export type PantryItem = CropDefinition | HoneyDefinition | DishDefinition;

const ITEMS: readonly PantryItem[] = [...CROPS, HONEY, ...DISHES];

export const pantryItem = (id: string): PantryItem | undefined => ITEMS.find((i) => i.id === id);
export const isDish = (item: PantryItem): item is DishDefinition => 'crops' in item;
export const inPantry = (save: SaveData, id: string): number => save.pantry[id] ?? 0;

export function addToPantry(save: SaveData, id: string, quantity: number): SaveData {
  const total = inPantry(save, id) + quantity;
  if (!Number.isInteger(quantity) || total < 0) return save;
  const pantry = { ...save.pantry, [id]: total };
  if (total === 0) delete pantry[id];
  return { ...save, pantry };
}

export function sellFromPantry(save: SaveData, id: string, quantity: number): { save: SaveData; coins: number; xp: number } {
  const item = pantryItem(id);
  if (!item || !Number.isInteger(quantity) || quantity <= 0 || inPantry(save, id) < quantity) return { save, coins: 0, xp: 0 };
  const coins = item.price * quantity;
  const xp = Math.floor(coins / COINS_PER_XP);
  const next = addXp(addCoins(addToPantry(save, id, -quantity), coins), xp);
  return { save: { ...next, stats: { ...next.stats, sold: next.stats.sold + quantity } }, coins, xp };
}
