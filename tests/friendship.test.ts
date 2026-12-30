import { describe, expect, it } from 'vitest';
import { villageTime } from '../src/gameplay/day';
import type { SaveData } from '../shared/save';
import { TEST_SAVE } from '../src/app/testSave';
import { EXPEDITIONS } from '../src/config/fishing';
import { FRIENDSHIP, MAX_HEARTS } from '../src/config/friendship';
import { INITIAL_SAVE } from '../src/config/game';
import { BUILDINGS } from '../src/data/buildings';
import { CROPS } from '../src/data/crops';
import { DISHES } from '../src/data/dishes';
import { FISH } from '../src/data/fish';
import { FRIENDS, type ResidentId } from '../src/data/friends';
import { RESIDENTS } from '../src/data/residents';
import { villageBoost } from '../src/gameplay/catch';
import { build } from '../src/gameplay/construction';
import { expeditionPlan } from '../src/gameplay/expedition';
import { canGift, chat, giftOptions, giveGift, heartProgress, heartsOf, linesOf, perk, totalHearts } from '../src/gameplay/friendship';
import { dayOf } from '../src/gameplay/day';
import { growMs } from '../src/gameplay/garden';
import { cookMs } from '../src/gameplay/kitchen';
import { orderReward } from '../src/gameplay/orders';
import { pantryItem } from '../src/gameplay/pantry';
import { migrateSave } from '../src/services/migrate';
import { friendPanel } from '../src/ui/panels';

const DAY = 86_400_000;
const NOON = villageTime(2027, 1, 10, 12);
const IDS = Object.keys(FRIENDS) as ResidentId[];
const stocked: SaveData = { ...TEST_SAVE, friends: {}, inventory: { 'corvina:normal': 3, 'sardinha:excelente': 2, 'tainha:normal': 40 }, pantry: { coentro: 2, caldo: 1 } };
const friendly = (id: string, points: number, save = stocked): SaveData => ({ ...save, friends: { ...save.friends, [id]: { points, giftDay: 0, chatDay: 0, tastes: [] } } });

describe('amizade', () => {
  it('todo morador tem gostos que existem, um deles do começo do jogo, e um capítulo por coração', () => {
    expect(IDS.sort()).toEqual(RESIDENTS.map((r) => r.id).sort());
    for (const id of IDS) {
      const { loves, story } = FRIENDS[id];
      const levels = loves.map((l) => FISH.find((f) => f.id === l.id)?.minLevel ?? [...CROPS, ...DISHES].find((d) => d.id === l.id)?.minLevel ?? (pantryItem(l.id) ? 13 : NaN));
      expect(levels.every((n) => n > 0), id).toBe(true);
      expect(Math.min(...levels), id).toBeLessThanOrEqual(4);
      expect(story).toHaveLength(MAX_HEARTS);
    }
    // Sem os separadores que o jogo evita.
    expect(JSON.stringify(FRIENDS)).not.toMatch(/[·—–→]/);
  });

  it('o gosto define quanto o presente aproxima', () => {
    const points = (key: string): number => giveGift(stocked, 'cida', key, NOON).save.friends.cida!.points;
    expect(points('corvina:normal')).toBe(FRIENDSHIP.gift.loved);
    expect(points('sardinha:excelente')).toBe(FRIENDSHIP.gift.liked);
    expect(points('caldo')).toBe(FRIENDSHIP.gift.liked);
    expect(points('tainha:normal')).toBe(FRIENDSHIP.gift.plain);
  });

  it('gasta uma unidade, guarda o gosto descoberto e para de dar a dica', () => {
    const { save, taste } = giveGift(stocked, 'cida', 'coentro', NOON);
    expect(taste).toBe('loved');
    expect(save.pantry.coentro).toBe(1);
    expect(save.friends.cida!.tastes).toEqual(['coentro']);
    const hint = FRIENDS.cida.loves[1]!.hint;
    expect(linesOf(stocked, 'cida', NOON)).toContain(hint);
    expect(linesOf(save, 'cida', NOON)).not.toContain(hint);
    expect(giftOptions(save, 'cida').find((g) => g.id === 'coentro')!.quantity).toBe(1);
  });

  it('um presente por dia: vira à meia-noite e atrasar o relógio não ajuda', () => {
    const { save } = giveGift(stocked, 'cida', 'corvina:normal', villageTime(2027, 1, 10, 23) + 59 * 60_000);
    expect(giveGift(save, 'cida', 'corvina:normal', villageTime(2027, 1, 10, 23) + 59.5 * 60_000).save).toBe(save);
    expect(canGift(save, 'cida', NOON - 3 * DAY)).toBe(false);
    expect(canGift(save, 'bento', NOON)).toBe(true);
    expect(canGift(save, 'cida', villageTime(2027, 1, 11) + 60_000)).toBe(true);
    expect(dayOf(NOON + DAY) - dayOf(NOON)).toBe(1);
  });

  it('a conversa conta uma vez por dia e a ausência não tira nada', () => {
    const first = chat(stocked, 'lia', NOON).save;
    expect(first.friends.lia!.points).toBe(1);
    expect(chat(first, 'lia', NOON + 1000).save).toBe(first);
    expect(chat(first, 'lia', NOON + 90 * DAY).save.friends.lia!.points).toBe(2);
  });

  it('cada coração entrega a sua lembrança uma vez', () => {
    const near = friendly('cida', FRIENDSHIP.hearts[0] - 1);
    const { save, heart } = chat(near, 'cida', NOON);
    expect(heart).toBe(1);
    expect(save.player.coins).toBe(near.player.coins + FRIENDSHIP.rewards[0].coins);
    expect(giveGift(save, 'cida', 'tainha:normal', NOON).heart).toBeNull();
    expect(heartProgress(save, 'cida')).toBe(0);
    expect(heartsOf(friendly('cida', 9999), 'cida')).toBe(MAX_HEARTS);
    expect(heartProgress(friendly('cida', 9999), 'cida')).toBe(1);
  });

  it('recusa desconhecido, item que não há e quem ainda não chegou', () => {
    const none = { ...stocked, buildings: [] };
    for (const [id, key] of [['ninguem', 'corvina:normal'], ['toString', 'corvina:normal'], ['cida', 'garoupa:boa'], ['cida', 'constructor'], ['zeca', 'corvina:normal']] as const) {
      expect(giveGift(none, id, key, NOON), `${id} ${key}`).toMatchObject({ save: none, taste: null });
    }
    expect(chat(none, 'zeca', NOON).save).toBe(none);
    expect(friendPanel('toString')).toBeNull();
  });

  it('as ajudas começam no terceiro coração, dobram no quinto e valem no jogo', () => {
    const [three, five] = [FRIENDSHIP.hearts[2], FRIENDSHIP.hearts[4]];
    const all = (points: number): SaveData => IDS.reduce<SaveData>((s, id) => friendly(id, points, s), { ...stocked, buildings: [] });
    const [none, some, best] = [all(three - 1), all(three), all(five)];
    for (const id of IDS) {
      expect(perk(none, id)).toBe(0);
      expect(perk(best, id)).toBeCloseTo(2 * perk(some, id));
    }
    const order = { id: 1, customerId: 'cida', lines: [{ speciesId: 'garoupa', form: 'fresco', quantity: 3 }], availableAt: 0 };
    const trip = EXPEDITIONS.at(-1)!;
    const [plain, helped] = [none, best].map((s) => ({
      paid: orderReward(s, order, NOON).coins,
      cook: cookMs(s, DISHES[5]!, NOON),
      grow: growMs(s, CROPS[3]!),
      rare: villageBoost(s, NOON),
      trip: expeditionPlan(s, trip, NOON),
      work: build({ ...s, player: { ...s.player, coins: 1e6 } }, 'market', 'x', NOON, ['x']).save.buildings[0]!.readyAt - NOON,
    }));
    expect(plain!.work).toBe(BUILDINGS.find((b) => b.id === 'market')!.buildSeconds * 1000);
    expect(helped!.work).toBeCloseTo(plain!.work * 0.8, -4);
    expect(helped!.paid / plain!.paid).toBeCloseTo(1.1, 1);
    expect(helped!.cook).toBeCloseTo(plain!.cook * 0.8, -3);
    expect(helped!.grow).toBeCloseTo(plain!.grow * 0.8, -3);
    expect(helped!.rare).toBeCloseTo(1.2);
    expect(helped!.trip.catches).toBeGreaterThan(plain!.trip.catches);
    expect(helped!.trip.durationMs).toBeLessThan(plain!.trip.durationMs);
    expect(totalHearts(best)).toBe(MAX_HEARTS * RESIDENTS.length);
  });

  it('save antigo começa sem amizades e lixo é descartado', () => {
    const { friends: _none, ...old } = TEST_SAVE;
    expect(migrateSave({ ...old, version: 9 })!.friends).toEqual({});
    const good = { points: 7, giftDay: 3, chatDay: 4, tastes: ['mel'] };
    expect(migrateSave({ ...INITIAL_SAVE, friends: { rosa: good, lia: { points: 'x' }, nico: 3 } })!.friends).toEqual({ rosa: good });
  });
});
