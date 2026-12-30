import type { SaveData } from '../../shared/save';
import { RARE_BOOST } from '../config/buildingLevels';
import { SEASON } from '../config/festivals';
import { FIGHT, FIRST_CATCH_XP, type Quality } from '../config/fishing';
import { FISH, type FishSpecies } from '../data/fish';
import { addItem, addXp } from './economy';
import { perk } from './friendship';
import { itemKey } from './items';
import { levelFromXp } from './progression';
import { atLevel, buildingLevel } from './renovation';
import { currentSea, seasonFish, speciesIn } from './seas';

export interface Catch {
  speciesId: string;
  quality: Quality;
  weightKg: number;
}

export type Random = () => number;

/** O que puxa a sorte para um lado. */
export interface Luck {
  region?: string;
  rareBoost?: number;
  /** Peixe da temporada. */
  season?: string;
}

/** Sorteia uma espécie do mar escolhido, liberada no nível e ponderada pela raridade. */
export function pickSpecies(level: number, random: Random, { region = 'costa-rasa', rareBoost = 1, season }: Luck = {}): FishSpecies {
  const local = speciesIn(region, level);
  const pool = local.length ? local : speciesIn('costa-rasa', level);
  const weight = (f: FishSpecies): number => FIGHT[f.rarity].weight * (f.rarity === 'comum' ? 1 : rareBoost) * (f.id === season ? SEASON.boost : 1);
  const total = pool.reduce((sum, f) => sum + weight(f), 0);
  let roll = random() * total;
  for (const species of pool) {
    roll -= weight(species);
    if (roll < 0) return species;
  }
  return pool[pool.length - 1]!;
}

/** Quanto o Observatório aumenta a chance dos peixes que não são comuns. */
export function observatoryBoost(save: SaveData, now: number): number {
  const level = buildingLevel(save, 'observatory', now);
  return level ? atLevel(RARE_BOOST, level) : 1;
}

/** Tudo o que ajuda os raros a aparecer, fora a isca: Observatório e Seu Nico. */
export const villageBoost = (save: SaveData, now: number): number => observatoryBoost(save, now) * (1 + perk(save, 'nico'));

/** A sorte de uma pescaria agora, no mar escolhido. `bait` é o efeito da isca. */
export function luckNow(save: SaveData, now: number, bait = 1): Luck {
  const { id } = currentSea(save);
  return { region: id, rareBoost: bait * villageBoost(save, now), season: seasonFish(id, levelFromXp(save.player.totalXp).level, now)?.id };
}

export function rollWeight(species: FishSpecies, random: Random): number {
  const [min, max] = species.weight;
  return Math.round((min + random() * (max - min)) * 100) / 100;
}

/** Guarda o peixe, registra a descoberta e concede XP. */
export function receiveCatch(save: SaveData, caught: Catch, xpFactor = 1): { save: SaveData; xp: number; isNew: boolean; isRecord: boolean } {
  const species = FISH.find((f) => f.id === caught.speciesId);
  if (!species) return { save, xp: 0, isNew: false, isRecord: false };
  const isNew = !Object.hasOwn(save.discovered, species.id);
  const xp = Math.round(FIGHT[species.rarity].xp * xpFactor) + (isNew ? FIRST_CATCH_XP : 0);
  const isRecord = !isNew && caught.weightKg > save.discovered[species.id]!;
  const best = Math.max(save.discovered[species.id] ?? 0, caught.weightKg);
  const next = addXp(addItem(save, itemKey(species.id, caught.quality), 1), xp);
  const stats = { ...next.stats, caught: next.stats.caught + 1 };
  return { save: { ...next, stats, discovered: { ...next.discovered, [species.id]: best } }, xp, isNew, isRecord };
}
