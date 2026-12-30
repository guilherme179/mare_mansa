/** Amizade com os moradores: conversa e presente uma vez por dia, corações, histórias e ajudas. */
import type { Friend, SaveData } from '../../shared/save';
import { FRIENDSHIP } from '../config/friendship';
import { FRIENDS, type FriendDefinition, type ResidentId } from '../data/friends';
import { RESIDENTS } from '../data/residents';
import { festivalNow } from './calendar';
import { dayOf } from './day';
import { addCoins, addItem, addXp } from './economy';
import { itemName, parseItem } from './items';
import { addToPantry, inPantry, isDish, pantryItem } from './pantry';

export type Taste = keyof typeof FRIENDSHIP.gift;

const NEW_FRIEND: Friend = { points: 0, giftDay: 0, chatDay: 0, tastes: [] };

const isResident = (id: string): id is ResidentId => Object.hasOwn(FRIENDS, id);
export const friendInfo = (id: string): FriendDefinition | undefined => (isResident(id) ? FRIENDS[id] : undefined);
export const friendOf = (save: SaveData, id: string): Friend => (Object.hasOwn(save.friends, id) ? save.friends[id]! : NEW_FRIEND);

const heartsFor = (points: number): number => FRIENDSHIP.hearts.filter((need) => points >= need).length;
export const heartsOf = (save: SaveData, id: string): number => heartsFor(friendOf(save, id).points);
export const totalHearts = (save: SaveData): number => RESIDENTS.reduce((sum, r) => sum + heartsOf(save, r.id), 0);

/** Quanto falta para o próximo coração, de 0 a 1. Com todos, 1. */
export function heartProgress(save: SaveData, id: string): number {
  const { points } = friendOf(save, id);
  const hearts = heartsFor(points);
  const [from, to] = [FRIENDSHIP.hearts[hearts - 1] ?? 0, FRIENDSHIP.hearts[hearts]];
  return to === undefined ? 1 : (points - from) / (to - from);
}

/** O morador já vive na vila? Alguns só chegam depois de uma construção. */
export const livesHere = (save: SaveData, id: string, now: number): boolean => {
  const resident = RESIDENTS.find((r) => r.id === id);
  return !!resident && (!resident.requires || save.buildings.some((b) => b.buildingId === resident.requires && now >= b.readyAt));
};

/** Fração da ajuda permanente deste amigo; 0 enquanto ele não a oferece. */
export function perk(save: SaveData, id: ResidentId): number {
  const step = FRIENDSHIP.perkHearts.filter((need) => heartsOf(save, id) >= need).length;
  return step ? FRIENDS[id].perk.values[step - 1]! : 0;
}

/** Duração de uma obra ou reforma, em ms, com a ajuda do Tonho. */
export const workMs = (save: SaveData, seconds: number): number => Math.round(seconds * (1 - perk(save, 'tonho'))) * 1000;

export const canGift = (save: SaveData, id: string, now: number): boolean => livesHere(save, id, now) && dayOf(now) > friendOf(save, id).giftDay;

/** O que se dá: uma chave do inventário ou um item da despensa. */
export interface Gift {
  key: string;
  /** Espécie ou item, que é o que define o gosto. */
  id: string;
  name: string;
  quantity: number;
  taste: Taste;
}

function giftFor(save: SaveData, id: ResidentId, key: string): Gift | null {
  const fish = parseItem(key);
  const pantry = fish ? undefined : pantryItem(key);
  const quantity = fish ? (save.inventory[key] ?? 0) : inPantry(save, key);
  if ((!fish && !pantry) || quantity < 1) return null;
  const itemId = fish ? fish.species.id : pantry!.id;
  const loved = FRIENDS[id].loves.some((l) => l.id === itemId);
  // Comida feita com carinho e peixe excelente agradam qualquer um.
  const liked = fish ? fish.quality === 'excelente' : isDish(pantry!) || pantry!.id === 'mel';
  return { key, id: itemId, name: fish ? itemName(fish) : pantry!.name, quantity, taste: loved ? 'loved' : liked ? 'liked' : 'plain' };
}

/** Tudo o que dá para presentear agora. */
export const giftOptions = (save: SaveData, id: string): Gift[] =>
  isResident(id) ? [...Object.keys(save.inventory), ...Object.keys(save.pantry)].flatMap((key) => giftFor(save, id, key) ?? []) : [];

export interface FriendResult {
  save: SaveData;
  /** Coração conquistado agora, ou null. */
  heart: number | null;
}

/** Soma pontos e, se um coração se completar, entrega a lembrança. */
function befriend(save: SaveData, id: string, points: number, change: Partial<Friend>): FriendResult {
  const friend = friendOf(save, id);
  const before = heartsFor(friend.points);
  const next: Friend = { ...friend, ...change, points: friend.points + points };
  const after = heartsFor(next.points);
  let result: SaveData = { ...save, friends: { ...save.friends, [id]: next } };
  for (const { coins, xp } of FRIENDSHIP.rewards.slice(before, after)) result = addXp(addCoins(result, coins), xp);
  return { save: result, heart: after > before ? after : null };
}

/** A primeira conversa do dia aproxima. */
export function chat(save: SaveData, id: string, now: number): FriendResult {
  if (!isResident(id) || !livesHere(save, id, now) || dayOf(now) <= friendOf(save, id).chatDay) return { save, heart: null };
  return befriend(save, id, FRIENDSHIP.chat, { chatDay: dayOf(now) });
}

export function giveGift(save: SaveData, id: string, key: string, now: number): FriendResult & { taste: Taste | null } {
  const gift = isResident(id) && canGift(save, id, now) ? giftFor(save, id, key) : null;
  if (!gift) return { save, heart: null, taste: null };
  const paid = parseItem(key) ? addItem(save, key, -1) : addToPantry(save, key, -1);
  const { tastes } = friendOf(save, id);
  const learned = gift.taste === 'loved' && !tastes.includes(gift.id) ? [...tastes, gift.id] : tastes;
  return { ...befriend(paid, id, FRIENDSHIP.gift[gift.taste], { giftDay: dayOf(now), tastes: learned }), taste: gift.taste };
}

/** O que a pessoa pode dizer agora: as falas de sempre, a festa de agora e dicas do que ela ainda não ganhou. */
export function linesOf(save: SaveData, id: string, now: number): readonly string[] {
  const resident = RESIDENTS.find((r) => r.id === id);
  if (!resident || !isResident(id)) return [];
  const { tastes } = friendOf(save, id);
  const hints = FRIENDS[id].loves.filter((l) => !tastes.includes(l.id)).map((l) => l.hint);
  // Cada um puxa um assunto diferente da festa.
  const party = festivalNow(now)?.festival.lines ?? [];
  const talk = party.length ? [party[RESIDENTS.indexOf(resident) % party.length], ...resident.lines] : resident.lines;
  // Alterna fala e dica.
  return Array.from({ length: Math.max(talk.length, hints.length) }, (_, i) => [talk[i], hints[i]]).flat().filter((l): l is string => !!l);
}
