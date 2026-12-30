/** Mares: quais estão abertos, quais peixes vivem neles e a temporada da semana. */
import type { SaveData } from '../../shared/save';
import { SEA_XP_PER_COIN, SEAS, type SeaDefinition } from '../config/seas';
import { createRandom } from '../core/random';
import { FISH, type FishSpecies, type RegionId } from '../data/fish';
import { dayOf } from './day';
import { addCoins, addXp } from './economy';
import { levelFromXp } from './progression';

export type SeaRefusal = 'unknown' | 'owned' | 'level' | 'coins';

export const seaById = (id: string): SeaDefinition | undefined => SEAS.find((s) => s.id === id);
/** A costa rasa é de todos. */
export const isSeaOpen = (save: SaveData, id: string): boolean => id === 'costa-rasa' || save.seas.includes(id);
export const openSeas = (save: SaveData): SeaDefinition[] => SEAS.filter((s) => isSeaOpen(save, s.id));
/** Onde o jogador pesca agora. */
export const currentSea = (save: SaveData): SeaDefinition => (isSeaOpen(save, save.sea) && seaById(save.sea)) || SEAS[0]!;

export const speciesIn = (region: string, level: number): FishSpecies[] => FISH.filter((f) => f.region === region && f.minLevel <= level);

/** O que se pode pedir a quem pesca: tudo que ele alcança, menos os peixes de uma vez na vida. */
export function commonCatch(save: SaveData): FishSpecies[] {
  const { level } = levelFromXp(save.player.totalXp);
  return FISH.filter((f) => f.minLevel <= level && isSeaOpen(save, f.region) && f.rarity !== 'épico' && f.rarity !== 'lendário');
}

export function seaRefusal(save: SaveData, id: string): SeaRefusal | null {
  const sea = seaById(id);
  if (!sea) return 'unknown';
  if (isSeaOpen(save, id)) return 'owned';
  if (levelFromXp(save.player.totalXp).level < sea.minLevel) return 'level';
  return save.player.coins < sea.cost ? 'coins' : null;
}

/** Compra a carta náutica e já leva o barco para lá. */
export function buyChart(save: SaveData, id: string): { save: SaveData; refusal: SeaRefusal | null } {
  const refusal = seaRefusal(save, id);
  if (refusal) return { save, refusal };
  const { cost } = seaById(id)!;
  const paid = addXp(addCoins(save, -cost), Math.round(cost * SEA_XP_PER_COIN));
  return { save: { ...paid, seas: [...paid.seas, id], sea: id }, refusal: null };
}

export const chooseSea = (save: SaveData, id: string): SaveData => (isSeaOpen(save, id) && save.sea !== id ? { ...save, sea: id } : save);

/** Semana de segunda a domingo; o dia 0 foi uma quinta-feira. */
const weekOf = (now: number): number => Math.floor((dayOf(now) + 3) / 7);

/** Peixe da temporada em um mar: muda toda segunda-feira. */
export function seasonFish(region: RegionId, level: number, now: number): FishSpecies | null {
  const pool = speciesIn(region, level).filter((f) => f.rarity !== 'épico' && f.rarity !== 'lendário');
  if (!pool.length) return null;
  const random = createRandom(weekOf(now) * 31 + SEAS.findIndex((s) => s.id === region));
  return pool[Math.floor(random() * pool.length)]!;
}
