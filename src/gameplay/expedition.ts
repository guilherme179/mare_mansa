import type { SaveData } from '../../shared/save';
import { TRIP_CATCHES, TRIP_TIME } from '../config/buildingLevels';
import { EXPEDITION_XP, EXPEDITIONS } from '../config/fishing';
import { createRandom } from '../core/random';
import { pickSpecies, receiveCatch, rollWeight, type Catch } from './catch';
import { perk } from './friendship';
import { seedOf } from './line';
import { levelFromXp } from './progression';
import { atLevel, buildingLevel } from './renovation';
import { currentSea } from './seas';
import { upgradeBonus } from './upgrades';

/** Duração e carga já considerando as melhorias do barco, o Estaleiro, a distância do mar e a ajuda da Lia e do Zeca. */
export function expeditionPlan(save: SaveData, option: { durationMs: number; catches: number }, now: number): { durationMs: number; catches: number } {
  const shipyard = buildingLevel(save, 'shipyard', now);
  return {
    durationMs: Math.round(option.durationMs * (1 - upgradeBonus(save, 'engine')) * (shipyard ? atLevel(TRIP_TIME, shipyard) : 1) * (1 - perk(save, 'zeca')) * currentSea(save).travel),
    catches: Math.round(option.catches * (1 + upgradeBonus(save, 'hold')) * (shipyard ? atLevel(TRIP_CATCHES, shipyard) : 1) * (1 + perk(save, 'lia'))),
  };
}

export function startExpedition(save: SaveData, durationId: string, now: number): SaveData {
  const option = EXPEDITIONS.find((e) => e.id === durationId);
  if (!option || save.expedition) return save;
  const level = levelFromXp(save.player.totalXp).level;
  const { durationMs, catches } = expeditionPlan(save, option, now);
  return { ...save, expedition: { durationId, startedAt: now, endsAt: now + durationMs, seed: seedOf(save, 2, save.stats.expeditions), level, catches, region: currentSea(save).id } };
}

export const remainingMs = (save: SaveData, now: number): number =>
  save.expedition ? Math.max(0, save.expedition.endsAt - now) : 0;

export function collectExpedition(save: SaveData, now: number): { save: SaveData; catches: Catch[]; xp: number } {
  const trip = save.expedition;
  if (!trip || now < trip.endsAt) return { save, catches: [], xp: 0 };
  const random = createRandom(trip.seed);
  let next: SaveData = { ...save, expedition: null, stats: { ...save.stats, expeditions: save.stats.expeditions + 1 } };
  let xp = 0;
  // Expedições trazem qualidade normal: a pesca ativa premia a habilidade.
  const catches = Array.from({ length: trip.catches }, (): Catch => {
    const species = pickSpecies(trip.level, random, { region: trip.region });
    return { speciesId: species.id, quality: 'normal', weightKg: rollWeight(species, random) };
  });
  for (const caught of catches) {
    const result = receiveCatch(next, caught, EXPEDITION_XP);
    next = result.save;
    xp += result.xp;
  }
  // Peixe de expedição não conta como pescado pelo jogador.
  next = { ...next, stats: { ...next.stats, caught: save.stats.caught } };
  return { save: next, catches, xp };
}
