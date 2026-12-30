import { PANTRY_FORM, type Order, type OrderLine, type SaveData } from '../../shared/save';
import { ORDER_SLOTS } from '../config/buildingLevels';
import { ORDERS } from '../config/production';
import { createRandom } from '../core/random';
import { CROPS } from '../data/crops';
import { CUSTOMERS } from '../data/customers';
import { DISHES } from '../data/dishes';
import { RECIPES, type Form } from '../data/recipes';
import { isBuilt } from './construction';
import { addCoins, addItem, addXp } from './economy';
import { perk } from './friendship';
import { itemKey, parseItem, unitPrice } from './items';
import { dishUnlocked } from './kitchen';
import { addToPantry, inPantry, pantryItem } from './pantry';
import { levelFromXp } from './progression';
import { roadsOf } from './roads';
import { atLevel, buildingLevel } from './renovation';
import { commonCatch } from './seas';

/** Pedido derivado do número sequencial: recarregar não muda o conteúdo. */
export function createOrder(save: SaveData, id: number, availableAt: number, now: number): Order {
  const random = createRandom(id * 7919);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!;
  const level = levelFromXp(save.player.totalXp).level;
  const species = commonCatch(save);
  // Só pede o que a vila consegue produzir.
  const forms: Form[] = ['fresco', ...RECIPES.filter((r) => isBuilt(save, r.buildingId, now)).map((r) => r.output)];
  const lines: OrderLine[] = [];
  const count = level >= 3 && random() < 0.4 ? 2 : 1;
  // No máximo uma linha da despensa: o resto do pedido continua vindo do mar.
  const dishes = isBuilt(save, 'kitchen', now) ? DISHES.filter((d) => dishUnlocked(save, d, now)) : [];
  const crops = CROPS.filter((c) => c.minLevel <= level);
  const roll = random();
  if (dishes.length && roll < ORDERS.dishChance) lines.push({ speciesId: pick(dishes).id, form: PANTRY_FORM, quantity: 1 });
  else if (crops.length && roll > 1 - ORDERS.cropChance) lines.push({ speciesId: pick(crops).id, form: PANTRY_FORM, quantity: 2 + Math.floor(random() * 3) });
  while (lines.length < count) {
    const speciesId = pick(species).id;
    if (lines.some((l) => l.speciesId === speciesId)) continue;
    lines.push({ speciesId, form: pick(forms), quantity: 1 + Math.floor(random() * 3) });
  }
  return { id, customerId: pick(CUSTOMERS).id, lines, availableAt };
}

/** Completa os pedidos do mercado. Devolve o mesmo save se nada faltar. */
export function ensureOrders(save: SaveData, now: number): SaveData {
  const level = buildingLevel(save, 'market', now);
  const slots = level ? atLevel(ORDER_SLOTS, level) : 0;
  if (save.orders.length >= slots) return save;
  const orders = [...save.orders];
  let serial = save.orderSerial;
  while (orders.length < slots) orders.push(createOrder(save, serial++, now, now));
  return { ...save, orders, orderSerial: serial };
}

export const linePrice = (l: OrderLine): number =>
  l.form === PANTRY_FORM ? (pantryItem(l.speciesId)?.price ?? 0) : unitPrice(itemKey(l.speciesId, 'normal', l.form as Form));

export function orderReward(save: SaveData, order: Order, now: number): { coins: number; xp: number } {
  const value = order.lines.reduce((sum, l) => sum + linePrice(l) * l.quantity, 0);
  const coins = Math.round(value * ORDERS.bonus * (1 + perk(save, 'cida') + roadsOf(save, now).bonus));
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
  line.form === PANTRY_FORM ? inPantry(save, line.speciesId) : matching(save, line).reduce((sum, [, n]) => sum + n, 0);

/** Tira do estoque o que uma linha pede, começando pela pior qualidade. */
export function takeLine(save: SaveData, line: OrderLine): SaveData {
  if (line.form === PANTRY_FORM) return addToPantry(save, line.speciesId, -line.quantity);
  let next = save;
  let missing = line.quantity;
  for (const [key, have] of matching(save, line)) {
    const used = Math.min(have, missing);
    next = addItem(next, key, -used);
    missing -= used;
    if (!missing) break;
  }
  return next;
}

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
  let next = order.lines.reduce(takeLine, save);
  const { coins, xp } = orderReward(save, order, now);
  next = { ...next, stats: { ...next.stats, orders: next.stats.orders + 1 } };
  return { save: replaceOrder(addXp(addCoins(next, coins), xp), orderId, now, now), coins, xp };
}

export function dismissOrder(save: SaveData, orderId: number, now: number): SaveData {
  const order = save.orders.find((o) => o.id === orderId);
  if (!order || now < order.availableAt) return save;
  return replaceOrder(save, orderId, now + ORDERS.dismissCooldownMs, now);
}
