import type { SaveData } from '../../shared/save';
import { EXPEDITIONS } from '../config/fishing';
import { createRandom } from '../core/random';
import { pickSpecies, receiveCatch, rollWeight, type Catch } from './catch';
import { levelFromXp } from './progression';

export function startExpedition(save: SaveData, durationId: string, now: number, seed: number): SaveData {
  const option = EXPEDITIONS.find((e) => e.id === durationId);
  if (!option || save.expedition) return save;
  const level = levelFromXp(save.player.totalXp).level;
  return { ...save, expedition: { durationId, startedAt: now, endsAt: now + option.durationMs, seed, level } };
}

export const remainingMs = (save: SaveData, now: number): number =>
  save.expedition ? Math.max(0, save.expedition.endsAt - now) : 0;

export function collectExpedition(save: SaveData, now: number): { save: SaveData; catches: Catch[]; xp: number } {
  const trip = save.expedition;
  const option = EXPEDITIONS.find((e) => e.id === trip?.durationId);
  if (!trip || !option || now < trip.endsAt) return { save, catches: [], xp: 0 };
  const random = createRandom(trip.seed);
  let next: SaveData = { ...save, expedition: null };
  let xp = 0;
  // Expedições trazem qualidade normal: a pesca ativa premia a habilidade.
  const catches = Array.from({ length: option.catches }, (): Catch => {
    const species = pickSpecies(trip.level, random);
    return { speciesId: species.id, quality: 'normal', weightKg: rollWeight(species, random) };
  });
  for (const caught of catches) {
    const result = receiveCatch(next, caught);
    next = result.save;
    xp += result.xp;
  }
  return { save: next, catches, xp };
}
