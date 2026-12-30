import { QUALITIES } from '../../config/fishing';
import { PANTRY_FORM, type OrderLine } from '../../../shared/save';
import { ORDERS } from '../../config/production';
import { CUSTOMERS } from '../../data/customers';
import { FISH } from '../../data/fish';
import { FORMS, type Form } from '../../data/recipes';
import { isBuilt } from '../../gameplay/construction';
import { itemName, unitPrice } from '../../gameplay/items';
import { canDeliver, orderReward, stockFor } from '../../gameplay/orders';
import { buildingIcon } from '../buildingIcon';
import { fishIcon } from '../fishIcon';
import { pantryItem } from '../../gameplay/pantry';
import { pantryIcon } from '../pantryIcon';
import { portrait } from '../portrait';
import { SCENES } from '../thumbs/scenes';
import { action, card, countdown, reward, stock, type PanelContext, type ToolbarPanel } from './common';

/** Nome e desenho do que o pedido quer; vazio se o jogo não conhece mais o item. */
export function describe(line: OrderLine): [string, string] {
  if (line.form === PANTRY_FORM) return [pantryItem(line.speciesId)?.name ?? '', pantryIcon(line.speciesId)];
  const species = FISH.find((f) => f.id === line.speciesId);
  if (!species || !Object.hasOwn(FORMS, line.form)) return ['', ''];
  return [itemName({ species, quality: 'normal', form: line.form as Form }), fishIcon(species.id)];
}

export const wantedLine = (art: string, name: string, have: number, need: number): string =>
  `<span class="wanted">${art}<span>${name ? `${need}× ${name} ` : ''}<b class="${have >= need ? 'ok' : 'missing'}">${have}/${need}</b></span></span>`;

export function orderCards({ save, now }: PanelContext): string {
  if (!isBuilt(save, 'market', now)) {
    return card({ art: buildingIcon('market'), title: 'Encomendas fechadas', detail: 'Construa o Mercado para receber pedidos.', muted: true });
  }
  return save.orders
    .map((order) => {
      if (order.availableAt > now) return card({ art: SCENES.hourglass, title: 'Novo pedido', detail: 'Chega daqui a pouco', side: countdown(order.availableAt, now) });
      const customer = CUSTOMERS.find((c) => c.id === order.customerId)?.name ?? 'Morador';
      const wanted = order.lines.map((line) => {
        const [name, art] = describe(line);
        if (!name) return '';
        const have = Math.min(stockFor(save, line), line.quantity);
        return wantedLine(art, name, have, line.quantity);
      });
      const { coins, xp } = orderReward(save, order, now);
      return card({
        art: portrait(order.customerId),
        title: customer,
        detail: wanted.join('') + reward('Paga', coins, xp),
        side:
          action('deliver', 'Entregar', String(order.id), 1, !canDeliver(save, order, now)) +
          `<button type="button" class="action secondary" data-action="dismiss" data-arg="${order.id}">Trocar</button>`,
      });
    })
    .join('');
}

const pantrySales = ({ save }: PanelContext): string =>
  Object.entries(save.pantry)
    .map(([id, quantity]) => {
      const item = pantryItem(id);
      return item
        ? card({
            art: pantryIcon(id),
            title: `${item.name} ×${quantity}`,
            detail: `${item.price} moedas cada`,
            side: action('sell-pantry', 'Vender 1', id) + action('sell-pantry', `Tudo (${item.price * quantity})`, id, quantity),
          })
        : '';
    })
    .join('');

const fishSales = ({ save }: PanelContext): string =>
  stock(save)
    .map((i) =>
      card({
        art: fishIcon(i.species.id),
        title: `${itemName(i)} ×${i.quantity}`,
        detail: `Qualidade ${QUALITIES[i.quality].label.toLowerCase()}, ${unitPrice(i.key)} moedas cada`,
        side: action('sell', 'Vender 1', i.key) + action('sell', `Tudo (${unitPrice(i.key) * i.quantity})`, i.key, i.quantity),
      }),
    )
    .join('');

const sales = (context: PanelContext): string =>
  fishSales(context) + pantrySales(context) || card({ art: SCENES.basket, title: 'Nada para vender', detail: 'Pesque ou mande o barco.' });

export const MARKET_PANEL: ToolbarPanel = {
  id: 'market',
  label: 'Mercado',
  art: buildingIcon('market'),
  initialTab: ({ save, now }) => (isBuilt(save, 'market', now) ? 'orders' : 'sell'),
  badge: ({ save, now }) => (isBuilt(save, 'market', now) ? save.orders.filter((o) => canDeliver(save, o, now)).length : 0),
  tabs: [
    {
      id: 'orders',
      label: 'Encomendas',
      notice: () => `Pagam ${Math.round((ORDERS.bonus - 1) * 100)}% a mais que a venda direta.`,
      render: orderCards,
    },
    { id: 'sell', label: 'Vender', notice: () => 'Venda direta, na hora.', render: sales },
  ],
};
