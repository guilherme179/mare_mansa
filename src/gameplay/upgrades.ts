import type { SaveData } from '../../shared/save';
import { DECORATIONS } from '../data/decorations';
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

export function buyDecoration(save: SaveData, id: string): SaveData {
  const decoration = DECORATIONS.find((d) => d.id === id);
  if (!decoration || save.decorations.includes(id)) return save;
  if (levelFromXp(save.player.totalXp).level < decoration.minLevel || save.player.coins < decoration.cost) return save;
  return { ...addCoins(save, -decoration.cost), decorations: [...save.decorations, id] };
}
