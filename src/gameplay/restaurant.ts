import type { SaveData } from '../../shared/save';
import { COINS_PER_XP } from '../config/fishing';
import { createRandom } from '../core/random';
import { FISH, type FishSpecies } from '../data/fish';
import { addCoins, addItem, addXp } from './economy';
import { parseItem, unitPrice } from './items';
import { levelFromXp } from './progression';

export const DISH_PERIOD_MS = 10 * 60_000;
export const DISH_BONUS = 2;

/** Peixe do dia: muda a cada período e só pede o que o jogador já consegue pescar. */
export function dishOfDay(save: SaveData, now: number): { species: FishSpecies; changesAt: number } {
  const period = Math.floor(now / DISH_PERIOD_MS);
  const level = levelFromXp(save.player.totalXp).level;
  const pool = FISH.filter((f) => f.minLevel <= level);
  const species = pool[Math.floor(createRandom(period)() * pool.length)]!;
  return { species, changesAt: (period + 1) * DISH_PERIOD_MS };
}

export const dishPrice = (key: string): number => unitPrice(key) * DISH_BONUS;

export function sellToRestaurant(save: SaveData, key: string, quantity: number, now: number): { save: SaveData; coins: number; xp: number } {
  const item = parseItem(key);
  const wanted = item?.form === 'fresco' && item.species.id === dishOfDay(save, now).species.id;
  if (!wanted || !Number.isInteger(quantity) || quantity <= 0 || (save.inventory[key] ?? 0) < quantity) {
    return { save, coins: 0, xp: 0 };
  }
  const coins = dishPrice(key) * quantity;
  const xp = Math.max(1, Math.floor(coins / COINS_PER_XP));
  const next = addXp(addCoins(addItem(save, key, -quantity), coins), xp);
  return { save: { ...next, stats: { ...next.stats, sold: next.stats.sold + quantity } }, coins, xp };
}
