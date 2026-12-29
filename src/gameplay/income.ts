import type { PlacedBuilding, SaveData } from '../../shared/save';
import { BUILDINGS } from '../data/buildings';
import { addCoins } from './economy';

const HOUR_MS = 3_600_000;

export interface IncomeState {
  amount: number;
  perHour: number;
  cap: number;
  /** Quando o cofre enche, em ms. */
  fullAt: number;
}

/** Quanto uma construção já juntou; null se ela não gera renda. */
export function incomeState(save: SaveData, building: PlacedBuilding, now: number): IncomeState | null {
  const rule = BUILDINGS.find((b) => b.id === building.buildingId)?.income;
  if (!rule) return null;
  const perHour = rule.perHour + (rule.perDecoration ?? 0) * save.decorations.length;
  const cap = perHour * rule.hoursCap;
  const since = Math.max(building.readyAt, building.collectedAt ?? 0);
  const amount = Math.min(cap, Math.floor((Math.max(0, now - since) / HOUR_MS) * perHour));
  return { amount, perHour, cap, fullAt: since + rule.hoursCap * HOUR_MS };
}

/** Sem XP: a renda passiva não acelera o nível. */
export function collectIncome(save: SaveData, lotId: string, now: number): { save: SaveData; coins: number } {
  const building = save.buildings.find((b) => b.lotId === lotId);
  const coins = building ? (incomeState(save, building, now)?.amount ?? 0) : 0;
  if (!coins) return { save, coins: 0 };
  const buildings = save.buildings.map((b) => (b.lotId === lotId ? { ...b, collectedAt: now } : b));
  return { save: { ...addCoins(save, coins), buildings }, coins };
}
