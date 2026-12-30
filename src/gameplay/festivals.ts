/** O que cada festa pede e o que ela dá. */
import { PANTRY_FORM, type FestivalEntry, type OrderLine, type SaveData } from '../../shared/save';
import { FESTIVAL } from '../config/festivals';
import { createRandom } from '../core/random';
import { CROPS } from '../data/crops';
import { FESTIVALS } from '../data/festivals';
import { FISH } from '../data/fish';
import { festivalNow, type Edition } from './calendar';
import { addCoins, addXp } from './economy';
import { dishUnlocked } from './kitchen';
import { isBuilt } from './construction';
import { linePrice, stockFor, takeLine } from './orders';
import { isDish, pantryItem } from './pantry';
import { levelFromXp } from './progression';
import { speciesIn } from './seas';

export const festivalEntry = (save: SaveData, id: string): FestivalEntry | undefined => (Object.hasOwn(save.festivals, id) ? save.festivals[id] : undefined);
export const festivalGifts = (save: SaveData, id: string): number => festivalEntry(save, id)?.gifts ?? 0;

/** Só o que a vila já consegue fazer. */
function makeLines(save: SaveData, { festival, year }: Edition, now: number): OrderLine[] {
  const { level } = levelFromXp(save.player.totalXp);
  const random = createRandom(year * 100 + FESTIVALS.indexOf(festival));
  const kitchen = isBuilt(save, 'kitchen', now);
  const wants = festival.wants.flatMap((id): OrderLine[] => {
    const amount = (kind: keyof typeof FESTIVAL.amount): number => Math.max(1, Math.round((FESTIVAL.amount[kind] + FESTIVAL.perLevel[kind] * (level - 1)) * (0.8 + random() * 0.4)));
    const fish = FISH.find((f) => f.id === id);
    if (fish) return fish.minLevel <= level ? [{ speciesId: id, form: 'fresco', quantity: amount('fish') }] : [];
    const item = pantryItem(id);
    if (!item) return [];
    if (isDish(item)) return kitchen && dishUnlocked(save, item, now) ? [{ speciesId: id, form: PANTRY_FORM, quantity: amount('dish') }] : [];
    // O mel vem do Apiário; as plantas, da horta.
    if ('growSeconds' in item ? item.minLevel > level : !isBuilt(save, 'apiary', now)) return [];
    return [{ speciesId: id, form: PANTRY_FORM, quantity: amount('crop') }];
  });
  // Os mais valiosos dão graça, mas sem repetir sempre os mesmos.
  const chosen = wants.map((line) => ({ line, order: random() })).sort((a, b) => a.order - b.order).slice(0, FESTIVAL.requests).map((w) => w.line);
  // No começo faltam opções: completa com o que já se pesca e se planta.
  const basics = [
    ...speciesIn('costa-rasa', level).map(({ id }): OrderLine => ({ speciesId: id, form: 'fresco', quantity: FESTIVAL.amount.fish })),
    ...CROPS.filter((c) => c.minLevel <= level).map(({ id }): OrderLine => ({ speciesId: id, form: PANTRY_FORM, quantity: FESTIVAL.amount.crop })),
  ];
  for (const line of basics) if (chosen.length < FESTIVAL.requests && !chosen.some((l) => l.speciesId === line.speciesId)) chosen.push(line);
  return chosen;
}

/** Prepara os pedidos da festa de agora. O que ficou pela metade em outro ano continua de onde parou. */
export function ensureFestival(save: SaveData, now: number): SaveData {
  const edition = festivalNow(now);
  if (!edition || levelFromXp(save.player.totalXp).level < FESTIVAL.minLevel) return save;
  const { id } = edition.festival;
  const entry = festivalEntry(save, id);
  if (entry && entry.edition >= edition.year) return save;
  const unfinished = entry && !entry.done.every(Boolean);
  const lines = unfinished ? entry.lines : makeLines(save, edition, now);
  const next: FestivalEntry = { edition: edition.year, lines, done: unfinished ? entry.done : lines.map(() => false), gifts: entry?.gifts ?? 0 };
  return { ...save, festivals: { ...save.festivals, [id]: next } };
}

export function requestReward(line: OrderLine): { coins: number; xp: number } {
  const coins = Math.round(linePrice(line) * line.quantity * FESTIVAL.bonus);
  return { coins, xp: Math.max(5, Math.round(coins / FESTIVAL.coinsPerXp)) };
}

export const canContribute = (save: SaveData, id: string, index: number, now: number): boolean => {
  const entry = festivalEntry(save, id);
  const line = entry?.lines[index];
  return !!line && !entry!.done[index] && festivalNow(now)?.festival.id === id && stockFor(save, line) >= line.quantity;
};

/** Entrega um pedido da festa. O último rende o enfeite dela. */
export function contribute(save: SaveData, id: string, index: number, now: number): { save: SaveData; coins: number; xp: number; finished: boolean } {
  if (!canContribute(save, id, index, now)) return { save, coins: 0, xp: 0, finished: false };
  const entry = save.festivals[id]!;
  const line = entry.lines[index]!;
  const done = entry.done.map((d, i) => d || i === index);
  const finished = done.every(Boolean);
  const { coins, xp } = requestReward(line);
  const paid = addXp(addCoins(takeLine(save, line), coins), xp);
  return { save: { ...paid, festivals: { ...paid.festivals, [id]: { ...entry, done, gifts: entry.gifts + Number(finished) } } }, coins, xp, finished };
}
