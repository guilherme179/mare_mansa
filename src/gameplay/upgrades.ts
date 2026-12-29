import type { SaveData } from '../../shared/save';
import { UPGRADES, type UpgradeId } from '../data/upgrades';
import { addCoins } from './economy';
import { levelFromXp } from './progression';

export const upgradeLevel = (save: SaveData, id: UpgradeId): number =>
  Math.min(save.upgrades[id] ?? 0, UPGRADES.find((u) => u.id === id)!.tiers.length);

/** Ganho acumulado da melhoria. */
export const upgradeBonus = (save: SaveData, id: UpgradeId): number =>
  upgradeLevel(save, id) * UPGRADES.find((u) => u.id === id)!.step;

export function buyUpgrade(save: SaveData, id: string): SaveData {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade) return save;
  const owned = upgradeLevel(save, upgrade.id);
  const tier = upgrade.tiers[owned];
  if (!tier || levelFromXp(save.player.totalXp).level < tier.minLevel || save.player.coins < tier.cost) return save;
  return { ...addCoins(save, -tier.cost), upgrades: { ...save.upgrades, [id]: owned + 1 } };
}
