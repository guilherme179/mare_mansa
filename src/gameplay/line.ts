/** A linha na água. O peixe que vai morder sai da semente do save: recarregar não muda a sorte, e o servidor sabe qual é. */
import type { SaveData } from '../../shared/save';
import { FIGHT, MINIGAME, type Quality } from '../config/fishing';
import { createRandom } from '../core/random';
import { FISH } from '../data/fish';
import { luckNow, pickSpecies, receiveCatch, rollWeight, type Catch } from './catch';
import { levelFromXp } from './progression';
import { activeBait, consumeBait } from './shop';
import { upgradeBonus } from './upgrades';

/** Mistura a semente do jogador com um contador, para cada sorteio ser diferente. */
export const seedOf = (save: SaveData, salt: number, n: number): number => (Math.imul(save.seed + salt, 0x9e3779b1) ^ Math.imul(n + 1, 0x85ebca6b)) >>> 0;

/** Lança: gasta a isca e define quem vai morder. */
export function throwLine(save: SaveData, now: number): SaveData {
  const random = createRandom(seedOf(save, 1, save.casts));
  const bait = activeBait(save);
  const species = pickSpecies(levelFromXp(save.player.totalXp).level, random, luckNow(save, now, bait?.rareBoost));
  // Nem com a melhor mão dá para tirar o peixe da água antes disso; a folga cobre diferenças de relógio.
  const fastest = MINIGAME.biteDelay[0] * (bait?.biteFactor ?? 1) + (1 - MINIGAME.startProgress) / (FIGHT[species.rarity].gain * (1 + upgradeBonus(save, 'reel')));
  return {
    ...consumeBait(save),
    casts: save.casts + 1,
    line: { speciesId: species.id, weightKg: rollWeight(species, random), readyAt: now + Math.floor(fastest * 800) },
  };
}

export type Landed = ReturnType<typeof receiveCatch> & { caught: Catch | null };

/** Tira da água o peixe que mordeu. A qualidade é a habilidade de quem pescou. */
export function land(save: SaveData, quality: Quality, now: number): Landed {
  const { line } = save;
  if (!line || now < line.readyAt || !FISH.some((f) => f.id === line.speciesId)) return { save, caught: null, xp: 0, isNew: false, isRecord: false };
  const caught: Catch = { speciesId: line.speciesId, quality, weightKg: line.weightKg };
  return { ...receiveCatch({ ...save, line: null }, caught), caught };
}
