/** Mel: junta sozinho no Apiário e vai para a despensa. */
import type { PlacedBuilding, SaveData } from '../../shared/save';
import { EXTRA_INCOME_HOURS, HONEY_PER_HOUR } from '../config/buildingLevels';
import { HONEY } from '../data/honey';
import { addToPantry } from './pantry';
import { atLevel, levelOf } from './renovation';

const HOUR_MS = 3_600_000;

export interface HoneyState {
  amount: number;
  perHour: number;
  cap: number;
  /** Quando os favos enchem, em ms. */
  fullAt: number;
}

export function honeyRule(level: number): { perHour: number; hoursCap: number } {
  return { perHour: atLevel(HONEY_PER_HOUR, level), hoursCap: HONEY.hoursCap + atLevel(EXTRA_INCOME_HOURS, level) };
}

/** Quanto mel um apiário já juntou; null para as outras construções. */
export function honeyState(building: PlacedBuilding, now: number): HoneyState | null {
  if (building.buildingId !== 'apiary') return null;
  const { perHour, hoursCap } = honeyRule(levelOf(building, now));
  const since = Math.max(building.readyAt, building.collectedAt ?? 0);
  const cap = Math.floor(perHour * hoursCap);
  return { amount: Math.min(cap, Math.floor((Math.max(0, now - since) / HOUR_MS) * perHour)), perHour, cap, fullAt: since + hoursCap * HOUR_MS };
}

export function collectHoney(save: SaveData, lotId: string, now: number): { save: SaveData; honey: number } {
  const building = save.buildings.find((b) => b.lotId === lotId);
  const state = building ? honeyState(building, now) : null;
  if (!building || !state?.amount) return { save, honey: 0 };
  // O pedaço de hora que sobrou continua contando, a não ser com os favos cheios.
  const collectedAt = state.amount >= state.cap ? now : Math.max(building.readyAt, building.collectedAt ?? 0) + Math.ceil((state.amount / state.perHour) * HOUR_MS);
  const buildings = save.buildings.map((b) => (b === building ? { ...b, collectedAt } : b));
  return { save: addToPantry({ ...save, buildings }, HONEY.id, state.amount), honey: state.amount };
}
