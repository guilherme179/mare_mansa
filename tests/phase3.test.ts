import { describe, expect, it } from 'vitest';
import { TEST_SAVE } from '../src/app/testSave';
import { INITIAL_SAVE } from '../src/config/game';
import { ORDER_SLOTS, WAREHOUSE_CAPACITY } from '../src/config/buildingLevels';
import { ORDERS, STORAGE } from '../src/config/production';
import { build, isStorageFull, storageCapacity } from '../src/gameplay/construction';
import { parseItem, unitPrice } from '../src/gameplay/items';
import { deliverOrder, dismissOrder, ensureOrders, orderReward } from '../src/gameplay/orders';
import { collectJob, startJob } from '../src/gameplay/production';
import { LocalStorageSaveRepository } from '../src/services/LocalStorageSaveRepository';
import { migrateSave } from '../src/services/migrate';

const LOTS = ['a', 'b'];
const LATER = 10_000_000;
const withBuilding = (id: string, lot = 'a') => build(TEST_SAVE, id, lot, 0, LOTS).save;

describe('construção', () => {
  it('cobra, concede XP e demora para ficar pronta', () => {
    const { save, refusal } = build(TEST_SAVE, 'warehouse', 'a', 1000, LOTS);
    expect(refusal).toBeNull();
    expect(save.player.coins).toBe(TEST_SAVE.player.coins - 300);
    expect(save.player.totalXp).toBeGreaterThan(TEST_SAVE.player.totalXp);
    expect(storageCapacity(save, 1000)).toBe(STORAGE.base);
    expect(storageCapacity(save, LATER)).toBe(WAREHOUSE_CAPACITY[0]);
  });

  it('recusa nível baixo, falta de moedas, repetição e terreno ocupado', () => {
    expect(build(INITIAL_SAVE, 'smokehouse', 'a', 0, LOTS).refusal).toBe('level');
    expect(build(INITIAL_SAVE, 'warehouse', 'a', 0, LOTS).refusal).toBe('coins');
    const built = withBuilding('market');
    expect(build(built, 'market', 'b', 0, LOTS).refusal).toBe('duplicate');
    expect(build(built, 'warehouse', 'a', 0, LOTS).refusal).toBe('occupied');
    expect(build(built, 'warehouse', 'z', 0, LOTS).refusal).toBe('occupied');
  });

  it('marca o estoque cheio', () => {
    expect(isStorageFull({ ...INITIAL_SAVE, inventory: { 'sardinha:normal': STORAGE.base } }, 0)).toBe(true);
  });
});

describe('produção', () => {
  const shop = withBuilding('fishmonger');

  it('transforma peixe fresco em produto mais valioso, só quando o tempo passa', () => {
    const busy = startJob(shop, 'a', 'tainha:boa', 5, LATER);
    expect(busy.inventory['tainha:boa']).toBe(3);
    expect(collectJob(busy, 'a', LATER + 99_999).quantity).toBe(0);
    const done = collectJob(busy, 'a', LATER + 100_000);
    expect(done.quantity).toBe(5);
    expect(done.save.inventory['tainha:boa:file']).toBe(5);
    expect(unitPrice('tainha:boa:file')).toBeGreaterThan(unitPrice('tainha:boa'));
    expect(collectJob(done.save, 'a', LATER * 2).quantity).toBe(0);
  });

  it('recusa obra inacabada, lote grande, produto repetido e fila dupla', () => {
    expect(startJob(shop, 'a', 'tainha:boa', 1, 0)).toBe(shop);
    expect(startJob(shop, 'a', 'tainha:boa', 6, LATER)).toBe(shop);
    const busy = startJob(shop, 'a', 'tainha:boa', 1, LATER);
    expect(startJob(busy, 'a', 'tainha:boa', 1, LATER)).toBe(busy);
    const withFillet = { ...shop, inventory: { 'tainha:boa:file': 3 } };
    expect(startJob(withFillet, 'a', 'tainha:boa:file', 1, LATER)).toBe(withFillet);
  });

  it('ignora chaves de item inventadas', () => {
    for (const key of ['tainha', 'tainha:boa:ouro', 'tainha:boa:file:x', 'dragao:boa']) expect(parseItem(key)).toBeNull();
  });
});

describe('encomendas', () => {
  const market = ensureOrders(withBuilding('market'), LATER);

  it('só chegam com o mercado pronto', () => {
    expect(ensureOrders(TEST_SAVE, LATER).orders).toEqual([]);
    expect(ensureOrders(withBuilding('market'), 0).orders).toEqual([]);
    expect(market.orders).toHaveLength(ORDER_SLOTS[0]);
    expect(ensureOrders(market, LATER)).toBe(market);
  });

  it('entregar consome o estoque, paga e traz outro pedido', () => {
    const order = market.orders[0]!;
    const inventory = Object.fromEntries(order.lines.map((l) => [`${l.speciesId}:normal`, l.quantity]));
    const result = deliverOrder({ ...market, inventory }, order.id, LATER);
    expect(result.coins).toBe(orderReward(INITIAL_SAVE, order, LATER).coins);
    expect(result.save.inventory).toEqual({});
    expect(result.save.orders.map((o) => o.id)).not.toContain(order.id);
    expect(result.save.orders).toHaveLength(ORDER_SLOTS[0]);
  });

  it('não entrega sem estoque e dispensar faz esperar', () => {
    const empty = { ...market, inventory: {} };
    expect(deliverOrder(empty, market.orders[0]!.id, LATER).save).toBe(empty);
    const next = dismissOrder(market, market.orders[0]!.id, LATER);
    expect(next.orders[0]!.availableAt).toBe(LATER + ORDERS.dismissCooldownMs);
  });
});

describe('proteção do save', () => {
  it('migra a versão 2', () => {
    const old = { version: 2, player: { coins: 7, gems: 0, totalXp: 9 }, inventory: { 'tainha:boa': 1 }, discovered: {}, expedition: null, buildings: [] };
    expect(migrateSave(old)).toMatchObject({ version: 13, inventory: { 'tainha:boa': 1 }, orders: [], orderSerial: 1 });
  });

  it('guarda cópia do que não consegue ler', async () => {
    const data = new Map([['k', '{quebrado']]);
    const repo = new LocalStorageSaveRepository('k', () => ({
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
    }));
    expect(await repo.load()).toBeNull();
    expect(data.get('k:backup')).toBe('{quebrado');
  });
});
