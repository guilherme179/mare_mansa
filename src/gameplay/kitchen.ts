import type { SaveData } from '../../shared/save';
import { COOK_TIME } from '../config/buildingLevels';
import { KITCHEN } from '../config/garden';
import type { BuildingId } from '../data/buildings';
import { DISHES, FISH_GROUPS, type DishDefinition, type IngredientId } from '../data/dishes';
import { RECIPES } from '../data/recipes';
import { isBuilt } from './construction';
import { addCoins, addItem, addXp } from './economy';
import { perk } from './friendship';
import { parseItem, unitPrice } from './items';
import { addToPantry, inPantry } from './pantry';
import { levelFromXp } from './progression';
import { atLevel, buildingLevel } from './renovation';

/** Peixes que servem na receita, do mais barato ao mais caro: o melhor fica guardado. */
function suitableFish(save: SaveData, dish: DishDefinition): [string, number][] {
  const species: readonly string[] = FISH_GROUPS[dish.fish.group].species;
  return Object.entries(save.inventory)
    .filter(([key]) => {
      const item = parseItem(key);
      return !!item && item.form === dish.fish.form && species.includes(item.species.id);
    })
    .sort(([a], [b]) => unitPrice(a) - unitPrice(b));
}

export const fishFor = (save: SaveData, dish: DishDefinition): number => suitableFish(save, dish).reduce((sum, [, n]) => sum + n, 0);

export const cropsOf = (dish: DishDefinition): [IngredientId, number][] => Object.entries(dish.crops) as [IngredientId, number][];

export const hasIngredients = (save: SaveData, dish: DishDefinition): boolean =>
  fishFor(save, dish) >= dish.fish.quantity && cropsOf(dish).every(([id, n]) => inPantry(save, id) >= n);

/** Construção que ainda falta para ter os ingredientes; null se não falta nenhuma. */
export function missingMaker(save: SaveData, dish: DishDefinition, now: number): BuildingId | null {
  const makers = RECIPES.filter((r) => r.output === dish.fish.form).map((r) => r.buildingId);
  if (dish.crops.mel) makers.push('apiary');
  return makers.find((id) => !isBuilt(save, id, now)) ?? null;
}

/** A vila já tem nível e construções para fazer este prato? */
export const dishUnlocked = (save: SaveData, dish: DishDefinition, now: number): boolean =>
  levelFromXp(save.player.totalXp).level >= dish.minLevel && !missingMaker(save, dish, now);

/** Tempo de preparo, em ms, com a Cozinha no nível de agora e a ajuda do Bento. */
export const cookMs = (save: SaveData, dish: DishDefinition, now: number): number =>
  Math.round(dish.cookSeconds * atLevel(COOK_TIME, buildingLevel(save, 'kitchen', now)) * (1 - perk(save, 'bento'))) * 1000;

export function cook(save: SaveData, dishId: string, now: number): SaveData {
  const dish = DISHES.find((d) => d.id === dishId);
  if (!dish || !isBuilt(save, 'kitchen', now) || save.kitchen.jobs.length >= save.kitchen.stoves) return save;
  if (!dishUnlocked(save, dish, now) || !hasIngredients(save, dish)) return save;
  let next = save;
  let missing = dish.fish.quantity;
  for (const [key, have] of suitableFish(save, dish)) {
    const used = Math.min(have, missing);
    if (used) next = addItem(next, key, -used);
    missing -= used;
  }
  for (const [id, n] of cropsOf(dish)) next = addToPantry(next, id, -n);
  const job = { dishId: dish.id, startedAt: now, endsAt: now + cookMs(save, dish, now) };
  return { ...next, kitchen: { ...next.kitchen, jobs: [...next.kitchen.jobs, job] } };
}

/** Tira do fogo tudo o que ficou pronto. */
export function serve(save: SaveData, now: number): { save: SaveData; served: string[]; xp: number } {
  const ready = save.kitchen.jobs.filter((j) => now >= j.endsAt);
  if (!ready.length) return { save, served: [], xp: 0 };
  let next: SaveData = { ...save, kitchen: { ...save.kitchen, jobs: save.kitchen.jobs.filter((j) => now < j.endsAt) } };
  let xp = 0;
  const served: string[] = [];
  for (const job of ready) {
    const dish = DISHES.find((d) => d.id === job.dishId);
    if (!dish) continue;
    next = addToPantry(next, dish.id, 1);
    xp += dish.xp;
    served.push(dish.id);
  }
  next = { ...next, stats: { ...next.stats, cooked: next.stats.cooked + served.length } };
  return { save: addXp(next, xp), served, xp };
}

export const nextStove = (save: SaveData) => KITCHEN.extraStoves[save.kitchen.stoves - KITCHEN.freeStoves];

export function buyStove(save: SaveData, now: number): SaveData {
  const offer = nextStove(save);
  if (!offer || !isBuilt(save, 'kitchen', now) || levelFromXp(save.player.totalXp).level < offer.minLevel || save.player.coins < offer.cost) return save;
  return { ...addCoins(save, -offer.cost), kitchen: { ...save.kitchen, stoves: save.kitchen.stoves + 1 } };
}
