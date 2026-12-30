import { describe, expect, it } from 'vitest';
import type { SaveData } from '../shared/save';
import { TEST_SAVE } from '../src/app/testSave';
import { FESTIVAL } from '../src/config/festivals';
import { FRIENDSHIP } from '../src/config/friendship';
import { INITIAL_SAVE } from '../src/config/game';
import { DECORATIONS, GIFT_DECORATIONS } from '../src/data/decorations';
import { CROPS } from '../src/data/crops';
import { FESTIVALS } from '../src/data/festivals';
import { FISH } from '../src/data/fish';
import { LEVEL_THRESHOLDS } from '../src/data/levels';
import { RESIDENTS } from '../src/data/residents';
import { villageTime } from '../src/gameplay/day';
import { comingFestivals, festivalNow } from '../src/gameplay/calendar';
import { buyRefusal, copiesOf, nearestSpot, placeDecoration, returnDecoration } from '../src/gameplay/decorating';
import { contribute, ensureFestival, festivalGifts } from '../src/gameplay/festivals';
import { linesOf } from '../src/gameplay/friendship';
import { stockFor } from '../src/gameplay/orders';
import { pantryItem } from '../src/gameplay/pantry';
import { migrateSave } from '../src/services/migrate';
import { PANELS } from '../src/ui/panels';

const on = (year: number, month: number, day: number, hour = 12): number => villageTime(year, month, day, hour);
const JUNE = on(2027, 6, 15);

/** Enche o estoque com o que a festa pede. */
const stock = (save: SaveData, id: string): SaveData => {
  let next = save;
  for (const line of save.festivals[id]!.lines) {
    next = line.form === 'despensa'
      ? { ...next, pantry: { ...next.pantry, [line.speciesId]: 99 } }
      : { ...next, inventory: { ...next.inventory, [`${line.speciesId}:normal`]: 99 } };
  }
  return next;
};
const finish = (save: SaveData, id: string, now: number): SaveData =>
  save.festivals[id]!.lines.reduce((s, _, i) => contribute(s, id, i, now).save, stock(save, id));

describe('calendário', () => {
  it('as festas não se sobrepõem e nenhuma espera passa de dois meses', () => {
    let gap = 0;
    for (let day = 0; day < 365; day++) {
      const now = on(2027, 1, 1) + day * 86_400_000;
      const active = FESTIVALS.filter((f) => {
        const date = new Date(now - 3 * 3_600_000);
        const [m, d] = [date.getUTCMonth() + 1, date.getUTCDate()];
        const at = m * 100 + d;
        const [from, to] = [f.from[0] * 100 + f.from[1], f.to[0] * 100 + f.to[1]];
        return from <= to ? at >= from && at <= to : at >= from || at <= to;
      });
      expect(active.length).toBeLessThanOrEqual(1);
      expect(festivalNow(now)?.festival.id).toBe(active[0]?.id);
      gap = active.length ? 0 : gap + 1;
      expect(gap).toBeLessThan(62);
    }
  });

  it('a virada do ano é uma edição só, do primeiro ao último minuto', () => {
    expect(festivalNow(on(2026, 12, 30))).toMatchObject({ year: 2026, festival: { id: 'virada' } });
    expect(festivalNow(on(2027, 1, 5))).toMatchObject({ year: 2026, festival: { id: 'virada' } });
    expect(festivalNow(on(2027, 1, 12, 23))?.festival.id).toBe('virada');
    expect(festivalNow(on(2027, 1, 13, 0))).toBeNull();
  });

  it('mostra as próximas em ordem, cada uma uma vez', () => {
    const coming = comingFestivals(JUNE);
    expect(coming.map((e) => e.festival.id)).toEqual(['ventos', 'primavera', 'regata', 'natal', 'virada', 'carnaval', 'lanternas', 'fartura', 'junina']);
    expect(coming.every((e) => e.startsAt > JUNE)).toBe(true);
  });

  it('todo pedido possível existe no jogo, e a festa não usa os separadores evitados', () => {
    for (const f of FESTIVALS) {
      for (const id of f.wants) expect(FISH.some((s) => s.id === id && s.region === 'costa-rasa') || !!pantryItem(id), `${f.id}: ${id}`).toBe(true);
      expect(GIFT_DECORATIONS.find((d) => d.id === f.prize)?.gift).toEqual({ festival: f.id });
    }
    expect(JSON.stringify(FESTIVALS)).not.toMatch(/[·—–→]/);
  });
});

describe('participar de uma festa', () => {
  it('a partir do nível 3, só pede o que o jogador consegue atender', () => {
    const early: SaveData = { ...INITIAL_SAVE, player: { ...INITIAL_SAVE.player, totalXp: LEVEL_THRESHOLDS[FESTIVAL.minLevel - 1]! } };
    for (const f of FESTIVALS) {
      const now = on(2027, f.from[0], f.from[1]);
      expect(ensureFestival(INITIAL_SAVE, now)).toBe(INITIAL_SAVE);
      const { lines } = ensureFestival(early, now).festivals[f.id]!;
      expect(lines, f.id).toHaveLength(FESTIVAL.requests);
      expect(new Set(lines.map((l) => l.speciesId)).size).toBe(FESTIVAL.requests);
      for (const l of lines) expect([...FISH, ...CROPS].find((s) => s.id === l.speciesId)!.minLevel, `${f.id}: ${l.speciesId}`).toBeLessThanOrEqual(FESTIVAL.minLevel);
    }
  });

  it('não recria nada enquanto a festa é a mesma, nem fora de festa', () => {
    const save = ensureFestival(TEST_SAVE, JUNE);
    expect(ensureFestival(save, JUNE + 86_400_000)).toBe(save);
    expect(ensureFestival(TEST_SAVE, on(2027, 9, 1))).toBe(TEST_SAVE);
  });

  it('entregar gasta o estoque, paga uma vez só e o último pedido dá o enfeite', () => {
    const save = stock(ensureFestival(TEST_SAVE, JUNE), 'junina');
    const [line] = save.festivals.junina!.lines;
    const one = contribute(save, 'junina', 0, JUNE);
    expect(one.coins).toBeGreaterThan(0);
    expect(one.save.player.coins).toBe(save.player.coins + one.coins);
    expect(stockFor(one.save, line!)).toBe(99 - line!.quantity);
    expect(contribute(one.save, 'junina', 0, JUNE).save).toBe(one.save);
    expect(festivalGifts(one.save, 'junina')).toBe(0);
    expect(buyRefusal(one.save, 'bonfire')).toBe('gift');
    const all = finish(save, 'junina', JUNE);
    expect(festivalGifts(all, 'junina')).toBe(1);
    expect(buyRefusal(all, 'bonfire')).toBeNull();
  });

  it('recusa sem estoque, fora da época e pedido inventado', () => {
    const save = ensureFestival({ ...TEST_SAVE, inventory: {}, pantry: {} }, JUNE);
    expect(contribute(save, 'junina', 0, JUNE).save).toBe(save);
    const full = stock(save, 'junina');
    expect(contribute(full, 'junina', 0, on(2027, 7, 5)).save).toBe(full);
    expect(contribute(full, 'junina', 9, JUNE).save).toBe(full);
    expect(contribute(full, 'toString', 0, JUNE).save).toBe(full);
  });

  it('o que ficou pela metade espera um ano, e a festa completa volta com outros pedidos', () => {
    const half = contribute(stock(ensureFestival(TEST_SAVE, JUNE), 'junina'), 'junina', 1, JUNE).save;
    const later = ensureFestival(half, on(2028, 6, 12));
    expect(later.festivals.junina).toEqual({ ...half.festivals.junina!, edition: 2028 });
    const done = finish(half, 'junina', JUNE);
    const again = ensureFestival(done, on(2028, 6, 12)).festivals.junina!;
    expect(again).toMatchObject({ edition: 2028, gifts: 1, done: Array(FESTIVAL.requests).fill(false) });
    // Voltar o relógio não reabre nada.
    expect(ensureFestival(done, JUNE - 86_400_000)).toBe(done);
  });

  it('os moradores comentam a festa', () => {
    const { lines } = FESTIVALS.find((f) => f.id === 'junina')!;
    expect(RESIDENTS.every((r) => linesOf(TEST_SAVE, r.id, JUNE).some((l) => lines.includes(l)))).toBe(true);
    expect(RESIDENTS.some((r) => linesOf(TEST_SAVE, r.id, on(2027, 9, 1)).some((l) => lines.includes(l)))).toBe(false);
  });
});

describe('presentes', () => {
  const friend = (points: number): SaveData => ({ ...TEST_SAVE, friends: { rosa: { points, giftDay: 0, chatDay: 0, tastes: [] } } });
  const best = friend(FRIENDSHIP.hearts.at(-1)!);

  it('cada morador e cada festa têm um presente, e nenhum tem preço', () => {
    expect(GIFT_DECORATIONS).toHaveLength(RESIDENTS.length + FESTIVALS.length);
    for (const r of RESIDENTS) expect(GIFT_DECORATIONS.filter((d) => 'friend' in d.gift && d.gift.friend === r.id), r.id).toHaveLength(1);
    expect(DECORATIONS.every((d) => ('gift' in d ? d.cost === 0 : d.cost > 0))).toBe(true);
  });

  it('a lembrança do amigo é uma só, e guardar devolve o direito de colocar', () => {
    expect(buyRefusal(friend(FRIENDSHIP.hearts.at(-1)! - 1), 'shadetree')).toBe('gift');
    const spot = nearestSpot([], 'shadetree', { u: -4, v: -19, rotation: 0 });
    const placed = placeDecoration(best, 'shadetree', spot);
    expect(placed.refusal).toBeNull();
    expect(placed.save.player.coins).toBe(best.player.coins);
    expect(buyRefusal(placed.save, 'shadetree')).toBe('placed');
    const back = returnDecoration(placed.save, 0);
    expect(back.coins).toBe(0);
    expect(buyRefusal(back.save, 'shadetree')).toBeNull();
  });

  it('cada edição completa dá mais uma cópia do prêmio', () => {
    const save: SaveData = { ...TEST_SAVE, festivals: { natal: { edition: 2028, lines: [], done: [], gifts: 2 } } };
    expect(copiesOf(save, 'seatree')).toBe(2);
    expect(copiesOf(save, 'bench')).toBe(Infinity);
  });
});

describe('save e painel das festas', () => {
  it('atualiza a v10 sem perder a viagem do barco e limpa o que veio quebrado', () => {
    const { festivals: _f, seas: _s, sea: _a, ...rest } = TEST_SAVE;
    const old = { ...rest, version: 10, expedition: { durationId: 'media', startedAt: 1, endsAt: 2, seed: 3, level: 1, catches: 9 } };
    expect(migrateSave(JSON.parse(JSON.stringify(old)))).toMatchObject({ version: 13, festivals: {}, seas: [], sea: 'costa-rasa', expedition: { region: 'costa-rasa', catches: 9 } });
    const entry = { edition: 2027, lines: [{ speciesId: 'tainha', form: 'fresco', quantity: 2 }], done: [true, true], gifts: 1 };
    const raw = JSON.parse(JSON.stringify({ ...TEST_SAVE, festivals: { junina: entry, natal: { edition: 'x' } }, seas: ['recife', 'lua'], sea: 'lua' }));
    expect(migrateSave(raw)).toMatchObject({ festivals: { junina: { ...entry, done: [true] } }, seas: ['recife'], sea: 'costa-rasa' });
    expect(Object.keys(migrateSave(raw)!.festivals)).toEqual(['junina']);
  });

  it('a aba mostra os pedidos de agora e as próximas datas', () => {
    const tab = PANELS.find((p) => p.id === 'goals')!.tabs.find((t) => t.id === 'festivals')!;
    const html = tab.render({ save: ensureFestival(TEST_SAVE, JUNE), level: 8, now: JUNE });
    expect(html).toContain('Arraial do Cais');
    expect(html.match(/data-action="contribute"/g)).toHaveLength(FESTIVAL.requests);
    expect(html).toContain('De 20 de julho a 8 de agosto');
    expect(html).not.toMatch(/undefined|NaN|[·—–→]/);
  });
});
