import { describe, expect, it } from 'vitest';
import type { SaveData } from '../shared/save';
import { lotViews } from '../src/app/lotViews';
import { TEST_SAVE } from '../src/app/testSave';
import { INITIAL_SAVE } from '../src/config/game';
import { GARDEN, KITCHEN, MAX_PLOTS } from '../src/config/garden';
import { BUILDINGS } from '../src/data/buildings';
import { CROPS } from '../src/data/crops';
import { DISHES, FISH_GROUPS } from '../src/data/dishes';
import { FISH } from '../src/data/fish';
import { HONEY } from '../src/data/honey';
import { buyPlot, growth, harvest, plant } from '../src/gameplay/garden';
import { buyStove, cook, cropsOf, serve } from '../src/gameplay/kitchen';
import { readyNews, sentence } from '../src/gameplay/news';
import { createOrder, deliverOrder, orderReward, stockFor } from '../src/gameplay/orders';
import { sellFromPantry } from '../src/gameplay/pantry';
import { migrateSave } from '../src/services/migrate';

const HOUR = 3_600_000;
const T0 = 1_000_000;
const rich: SaveData = { ...TEST_SAVE, player: { ...TEST_SAVE.player, coins: 99_000, totalXp: 1_000_000 } };
const withKitchen: SaveData = {
  ...rich,
  buildings: [{ buildingId: 'kitchen', lotId: 'a', readyAt: 0, job: null }],
  inventory: { 'robalo:excelente': 2, 'tainha:normal': 2 },
  pantry: { tomate: 9, coentro: 9, mandioca: 9 },
};

describe('horta', () => {
  it('planta só nos vazios, até onde as moedas dão', () => {
    const { save, planted } = plant(rich, 'tomate', 99, T0);
    expect(planted).toBe(GARDEN.freePlots);
    expect(save.player.coins).toBe(rich.player.coins - 2 * GARDEN.freePlots);
    expect(plant(save, 'tomate', 1, T0)).toEqual({ save, planted: 0 });
    const poor = { ...rich, player: { ...rich.player, coins: 5 } };
    expect(plant(poor, 'tomate', 3, T0).planted).toBe(2);
    expect(plant(INITIAL_SAVE, 'tomate', 1, T0).planted).toBe(0);
    for (const bad of [0, -1, Number.NaN]) expect(plant(rich, 'tomate', bad, T0).planted).toBe(0);
  });

  it('cresce com o tempo, colhe uma vez e nunca murcha', () => {
    const { save } = plant(rich, 'tomate', 2, T0);
    expect(growth(save.garden[0]!, T0 + 60_000)).toBeCloseTo(0.5);
    expect(harvest(save, T0 + 60_000).save).toBe(save);
    const later = T0 + 1000 * HOUR;
    const one = harvest(save, later, 0);
    expect(one.gathered).toEqual({ tomate: 2 });
    const all = harvest(one.save, later);
    expect(all.save.pantry.tomate).toBe(4);
    expect(all.save.stats.harvested).toBe(4);
    expect(harvest(all.save, later).save).toBe(all.save);
  });

  it('vende canteiros até o limite', () => {
    let save = rich;
    for (let i = 0; i < 30; i++) save = buyPlot(save);
    expect(save.garden).toHaveLength(MAX_PLOTS);
    expect(save.player.coins).toBe(rich.player.coins - GARDEN.extraPlots.reduce((sum, p) => sum + p.cost, 0));
  });
});

describe('cozinha', () => {
  it('usa primeiro o peixe mais barato e entrega o prato no tempo certo', () => {
    const busy = cook(withKitchen, 'caldo', T0);
    expect(busy.inventory).toEqual({ 'robalo:excelente': 2, 'tainha:normal': 1 });
    expect(busy.pantry).toEqual({ tomate: 8, coentro: 7, mandioca: 9 });
    expect(serve(busy, T0 + 1000).save).toBe(busy);
    const done = serve(busy, T0 + HOUR);
    expect(done.served).toEqual(['caldo']);
    expect(done.save.pantry.caldo).toBe(1);
    expect(done.save.stats.cooked).toBe(1);
    expect(serve(done.save, T0 + HOUR).served).toEqual([]);
  });

  it('recusa sem cozinha, sem ingrediente, sem fogão livre ou sem a construção do ingrediente', () => {
    expect(cook({ ...withKitchen, buildings: [] }, 'caldo', T0).kitchen.jobs).toEqual([]);
    const empty = { ...withKitchen, pantry: {} };
    expect(cook(empty, 'caldo', T0)).toBe(empty);
    const full = cook(cook(withKitchen, 'caldo', T0), 'pirao', T0);
    expect(full.kitchen.jobs).toHaveLength(KITCHEN.freeStoves);
    expect(cook(full, 'caldo', T0)).toBe(full);
    const fillet = { ...withKitchen, inventory: { 'tainha:normal:file': 5 }, pantry: { limao: 9, coentro: 9 } };
    expect(cook(fillet, 'ceviche', T0)).toBe(fillet);
  });

  it('avisa na vila e vende fogões até o limite', () => {
    const busy = cook(withKitchen, 'caldo', T0);
    const status = (save: SaveData, now: number) => lotViews(save, now)[0]!.status;
    expect([status(withKitchen, T0), status(busy, T0), status(busy, T0 + HOUR)]).toEqual(['idle', 'working', 'ready']);
    let save = withKitchen;
    for (let i = 0; i < 9; i++) save = buyStove(save, T0);
    expect(save.kitchen.stoves).toBe(KITCHEN.freeStoves + KITCHEN.extraStoves.length);
  });

  it('todo prato vale bem mais que os ingredientes e só pede o que já dá para plantar', () => {
    for (const dish of DISHES) {
      const { species } = FISH_GROUPS[dish.fish.group];
      const factor = { fresco: 1, file: 1.8, defumado: 2.6 }[dish.fish.form];
      const cheapest = Math.min(...species.map((id) => FISH.find((f) => f.id === id)!.basePrice));
      const crops = cropsOf(dish).map(([id, n]) => ({ crop: CROPS.find((c) => c.id === id) ?? { ...HONEY, minLevel: BUILDINGS.find((b) => b.id === 'apiary')!.minLevel }, n }));
      const value = cheapest * factor * dish.fish.quantity + crops.reduce((sum, { crop, n }) => sum + crop.price * n, 0);
      expect(dish.price, dish.name).toBeGreaterThan(value * 1.3);
      for (const { crop } of crops) expect(crop.minLevel, `${dish.name}: ${crop.name}`).toBeLessThanOrEqual(dish.minLevel);
      expect(species.some((id) => FISH.find((f) => f.id === id)!.minLevel <= dish.minLevel)).toBe(true);
    }
  });
});

describe('despensa e pedidos', () => {
  it('vende só o que existe', () => {
    expect(sellFromPantry(withKitchen, 'tomate', 9).coins).toBe(27);
    for (const [id, n] of [['tomate', 10], ['tomate', -1], ['nada', 1]] as const) expect(sellFromPantry(withKitchen, id, n).save).toBe(withKitchen);
  });

  it('os pedidos misturam mar, horta e cozinha, e a entrega desconta da despensa', () => {
    const orders = Array.from({ length: 200 }, (_, id) => createOrder(withKitchen, id, 0, T0));
    const pantryOrders = orders.filter((o) => o.lines.some((l) => l.form === 'despensa'));
    expect(pantryOrders.length).toBeGreaterThan(80);
    expect(pantryOrders.length).toBeLessThan(180);
    // Sem Peixaria nem Defumador, ninguém pede prato que depende deles.
    expect(orders.flatMap((o) => o.lines).some((l) => ['ceviche', 'bolinho', 'isca-frita'].includes(l.speciesId))).toBe(false);
    const order = pantryOrders.find((o) => o.lines.length === 1)!;
    const line = order.lines[0]!;
    const save = { ...withKitchen, orders: [order], pantry: { [line.speciesId]: line.quantity } };
    expect(stockFor(save, line)).toBe(line.quantity);
    const result = deliverOrder(save, order.id, T0);
    expect(result.coins).toBe(orderReward(TEST_SAVE, order, T0).coins);
    expect(result.save.pantry).toEqual({});
  });

  it('quem ainda não tem horta não recebe pedido dela', () => {
    const lines = Array.from({ length: 100 }, (_, id) => createOrder(INITIAL_SAVE, id, 0, T0)).flatMap((o) => o.lines);
    expect(lines.some((l) => l.form === 'despensa')).toBe(false);
  });
});

describe('volta para a vila', () => {
  it('conta o que ficou pronto, e nada quando não há novidade', () => {
    expect(readyNews(rich, T0)).toEqual([]);
    const busy = cook(plant(withKitchen, 'tomate', 2, T0).save, 'caldo', T0);
    expect(readyNews(busy, T0 + HOUR)).toEqual(['2 canteiros estão no ponto de colher', 'um prato ficou pronto']);
    expect(sentence(['a', 'b', 'c'])).toBe('a, b e c');
  });
});

describe('save com horta', () => {
  it('migra o save anterior sem perder nada', () => {
    const { garden: _g, kitchen: _k, pantry: _p, ...old } = TEST_SAVE;
    const save = migrateSave({ ...old, version: 6, stats: { caught: 5 } })!;
    expect(save).toMatchObject({ version: 13, player: TEST_SAVE.player, inventory: TEST_SAVE.inventory, pantry: {}, kitchen: { stoves: 2, jobs: [] } });
    expect(save.garden).toHaveLength(GARDEN.freePlots);
    expect(save.stats).toMatchObject({ caught: 5, harvested: 0, cooked: 0 });
  });

  it('volta igual depois de salvo e descarta o que estiver corrompido', () => {
    const busy = cook(plant(withKitchen, 'tomate', 2, T0).save, 'caldo', T0);
    expect(migrateSave(JSON.parse(JSON.stringify(busy)))).toEqual(busy);
    const broken = migrateSave({ ...busy, garden: ['x', { cropId: 3 }], kitchen: { stoves: 99, jobs: [1] }, pantry: null })!;
    expect(broken.garden).toHaveLength(GARDEN.freePlots);
    expect(broken.kitchen).toEqual({ stoves: 5, jobs: [] });
  });
});
