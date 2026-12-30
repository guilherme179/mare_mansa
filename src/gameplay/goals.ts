import type { SaveData } from '../../shared/save';
import { GOALS, type Goal } from '../data/goals';
import { openAreas } from './areas';
import { isBuilt } from './construction';
import { decorationKinds } from './decorating';
import { addCoins, addXp } from './economy';
import { totalHearts } from './friendship';
import { renovationCount } from './renovation';
import { roadLevel } from './roads';
import { openSeas } from './seas';

export const ACTIVE_GOALS = 3;

export const activeGoals = (save: SaveData): Goal[] =>
  GOALS.filter((g) => !save.claimedGoals.includes(g.id)).slice(0, ACTIVE_GOALS);

export function goalProgress(save: SaveData, goal: Goal, now: number): { have: number; need: number; done: boolean } {
  const o = goal.objective;
  const need = o.kind === 'building' ? 1 : o.need;
  const raw =
    o.kind === 'stat'
      ? save.stats[o.stat]
      : o.kind === 'species'
        ? Object.keys(save.discovered).length
        : o.kind === 'building'
          ? Number(isBuilt(save, o.building, now))
          : o.kind === 'renovations'
            ? renovationCount(save, now)
            : o.kind === 'areas'
              ? openAreas(save, now).length
            : o.kind === 'roads'
              ? roadLevel(save, now)
            : o.kind === 'seas'
              ? openSeas(save).length - 1
            : o.kind === 'hearts'
              ? totalHearts(save)
            : o.kind === 'upgrades'
              ? Object.values(save.upgrades).reduce((a, b) => a + b, 0)
              : o.kind === 'decorationKinds'
                ? decorationKinds(save)
                : save.decorations.length;
  return { have: Math.min(raw, need), need, done: raw >= need };
}

export function claimGoal(save: SaveData, id: string, now: number): { save: SaveData; goal: Goal | null } {
  const goal = activeGoals(save).find((g) => g.id === id);
  if (!goal || !goalProgress(save, goal, now).done) return { save, goal: null };
  const paid = addXp(addCoins(save, goal.coins), goal.xp);
  return { save: { ...paid, claimedGoals: [...paid.claimedGoals, id] }, goal };
}
