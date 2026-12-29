import type { SaveData } from '../../shared/save';
import { COINS_PER_XP } from '../config/fishing';
import { addCoins, addItem, addXp } from './economy';
import { unitPrice } from './items';

export function sellItem(save: SaveData, key: string, quantity: number): { save: SaveData; coins: number; xp: number } {
  const coins = unitPrice(key) * quantity;
  if (!Number.isInteger(quantity) || quantity <= 0 || coins <= 0 || (save.inventory[key] ?? 0) < quantity) {
    return { save, coins: 0, xp: 0 };
  }
  const xp = Math.max(1, Math.floor(coins / COINS_PER_XP));
  const next = addXp(addCoins(addItem(save, key, -quantity), coins), xp);
  return { save: { ...next, stats: { ...next.stats, sold: next.stats.sold + quantity } }, coins, xp };
}
