import type { Order, OrderLine, SaveData } from '../../shared/save';
import { ORDERS } from '../config/production';
import { createRandom } from '../core/random';
import { CUSTOMERS } from '../data/customers';
import { FISH } from '../data/fish';
import { RECIPES, type Form } from '../data/recipes';
import { isBuilt } from './construction';
import { addCoins, addItem, addXp } from './economy';
import { itemKey, parseItem, unitPrice } from './items';
import { levelFromXp } from './progression';

/** Pedido derivado do número sequencial: recarregar não muda o conteúdo. */
export function createOrder(save: SaveData, id: number, availableAt: number, now: number): Order {
  const random = createRandom(id * 7919);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!;
  const level = levelFromXp(save.player.totalXp).level;
  const species = FISH.filter((f) => f.minLevel <= level);
  // Só pede o que a vila consegue produzir.
  const forms: Form[] = ['fresco', ...RECIPES.filter((r) => isBuilt(save, r.buildingId, now)).map((r) => r.output)];
  const lines: OrderLine[] = [];
  const count = level >= 3 && random() < 0.4 ? 2 : 1;
  while (lines.length < count) {
    const speciesId = pick(species).id;
    if (lines.some((l) => l.speciesId === speciesId)) continue;
    lines.push({ speciesId, form: pick(forms), quantity: 1 + Math.floor(random() * 3) });
  }
  return { id, customerId: pick(CUSTOMERS).id, lines, availableAt };
}

/** Completa os pedidos do mercado. Devolve o mesmo save se nada faltar. */
export function ensureOrders(save: SaveData, now: number): SaveData {
  if (!isBuilt(save, 'market', now) || save.orders.length >= ORDERS.slots) return save;
  const orders = [...save.orders];
  let serial = save.orderSerial;
  while (orders.length < ORDERS.slots) orders.push(createOrder(save, serial++, now, now));
  return { ...save, orders, orderSerial: serial };
}

export function orderReward(order: Order): { coins: number; xp: number } {
  const value = order.lines.reduce(
    (sum, l) => sum + unitPrice(itemKey(l.speciesId, 'normal', l.form as Form)) * l.quantity,
    0,
  );
  const coins = Math.round(value * ORDERS.bonus);
  return { coins, xp: Math.max(5, Math.round(coins / ORDERS.coinsPerXp)) };
}

/** Itens que atendem uma linha, da pior qualidade para a melhor. */
function matching(save: SaveData, line: OrderLine): [string, number][] {
  return Object.entries(save.inventory)
    .filter(([key]) => {
      const item = parseItem(key);
      return item?.species.id === line.speciesId && item.form === line.form;
    })
    .sort(([a], [b]) => unitPrice(a) - unitPrice(b));
}

export const stockFor = (save: SaveData, line: OrderLine): number =>
  matching(save, line).reduce((sum, [, n]) => sum + n, 0);

const replaceOrder = (save: SaveData, orderId: number, availableAt: number, now: number): SaveData => ({
  ...save,
  orders: save.orders.map((o) => (o.id === orderId ? createOrder(save, save.orderSerial, availableAt, now) : o)),
  orderSerial: save.orderSerial + 1,
});

export const canDeliver = (save: SaveData, order: Order, now: number): boolean =>
  now >= order.availableAt && order.lines.every((l) => stockFor(save, l) >= l.quantity);

export function deliverOrder(save: SaveData, orderId: number, now: number): { save: SaveData; coins: number; xp: number } {
  const order = save.orders.find((o) => o.id === orderId);
  if (!order || !canDeliver(save, order, now)) {
    return { save, coins: 0, xp: 0 };
  }
  let next = save;
  for (const line of order.lines) {
    let missing = line.quantity;
    for (const [key, have] of matching(next, line)) {
      const used = Math.min(have, missing);
      next = addItem(next, key, -used);
      missing -= used;
      if (!missing) break;
    }
  }
  const { coins, xp } = orderReward(order);
  next = { ...next, stats: { ...next.stats, orders: next.stats.orders + 1 } };
  return { save: replaceOrder(addXp(addCoins(next, coins), xp), orderId, now, now), coins, xp };
}

export function dismissOrder(save: SaveData, orderId: number, now: number): SaveData {
  const order = save.orders.find((o) => o.id === orderId);
  if (!order || now < order.availableAt) return save;
  return replaceOrder(save, orderId, now + ORDERS.dismissCooldownMs, now);
}
