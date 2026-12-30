/** Visitas entre vilas de amigos. */
import type { SaveData } from '../../shared/save';
import { INITIAL_SAVE } from '../config/game';
import { SOCIAL } from '../config/social';
import { addCoins, addXp } from './economy';
import { levelFromXp } from './progression';

const reward = (save: SaveData, { coins, coinsPerLevel }: { coins: number; coinsPerLevel: number }): number => coins + coinsPerLevel * levelFromXp(save.player.totalXp).level;

/** Abre os agrados deixados pelos amigos. */
export function openTreats(save: SaveData, treats: number): { save: SaveData; coins: number } {
  const coins = reward(save, SOCIAL.treat) * treats;
  return { save: addCoins(save, coins), coins };
}

/** O que o visitante ganha por deixar um agrado. */
export function thankVisitor(save: SaveData): { save: SaveData; coins: number; xp: number } {
  const coins = reward(save, SOCIAL.visitor);
  return { save: addXp(addCoins(save, coins), SOCIAL.visitor.xp), coins, xp: SOCIAL.visitor.xp };
}

/** O que um amigo pode ver: a vila, nunca moedas, estoque ou pedidos. */
export const visibleVillage = (save: SaveData): SaveData => ({
  ...structuredClone(INITIAL_SAVE),
  player: { coins: 0, gems: 0, totalXp: save.player.totalXp },
  buildings: save.buildings.map(({ job, ...b }) => ({ ...b, job: job && { output: '', quantity: 0, endsAt: job.endsAt } })),
  decorations: save.decorations,
  garden: save.garden,
  areas: save.areas,
  roads: save.roads,
  expedition: save.expedition,
  tutorial: 'done',
});
