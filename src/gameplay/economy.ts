import type { SaveData } from '../../shared/save';

/** Operações puras sobre o save. Retornam o mesmo objeto quando recusam a operação. */
export function addCoins(save: SaveData, amount: number): SaveData {
  const coins = save.player.coins + amount;
  if (!Number.isInteger(amount) || coins < 0) return save;
  return { ...save, player: { ...save.player, coins } };
}

export function addXp(save: SaveData, amount: number): SaveData {
  if (!Number.isInteger(amount) || amount <= 0) return save;
  return { ...save, player: { ...save.player, totalXp: save.player.totalXp + amount } };
}

export function addItem(save: SaveData, itemId: string, quantity: number): SaveData {
  const total = (save.inventory[itemId] ?? 0) + quantity;
  if (!Number.isInteger(quantity) || total < 0) return save;
  const inventory = { ...save.inventory, [itemId]: total };
  if (total === 0) delete inventory[itemId];
  return { ...save, inventory };
}
