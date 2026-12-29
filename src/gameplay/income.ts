import type { PlacedBuilding, SaveData } from '../../shared/save';
import { BUILDINGS } from '../data/buildings';
import { EXTRA_INCOME_HOURS, INCOME_FACTOR } from '../config/buildingLevels';
import { decorationKinds } from './decorating';
import { addCoins } from './economy';
import { atLevel, levelOf } from './renovation';

const HOUR_MS = 3_600_000;

export interface IncomeState {
  amount: number;
  perHour: number;
  cap: number;
  /** Quando o cofre enche, em ms. */
  fullAt: number;
}

/** Quanto uma construção rende em um nível; null se ela não gera renda. */
export function incomeRule(save: SaveData, buildingId: string, level: number): { perHour: number; hoursCap: number } | null {
  const rule = BUILDINGS.find((b) => b.id === buildingId)?.income;
  if (!rule) return null;
  const base = rule.perHour + (rule.perDecoration ?? 0) * Math.min(rule.maxDecorations ?? Infinity, decorationKinds(save));
  return { perHour: Math.round(base * atLevel(INCOME_FACTOR, level)), hoursCap: rule.hoursCap + atLevel(EXTRA_INCOME_HOURS, level) };
}

/**
 * Quanto uma construção já juntou; null se ela não gera renda.
 * Quando a reforma termina, o que estava no cofre passa a contar pelo nível novo: um agrado, não um erro.
 */
export function incomeState(save: SaveData, building: PlacedBuilding, now: number): IncomeState | null {
  const rule = incomeRule(save, building.buildingId, levelOf(building, now));
  if (!rule) return null;
  const { perHour } = rule;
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
