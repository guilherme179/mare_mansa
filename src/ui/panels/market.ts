import { QUALITIES } from '../../config/fishing';
import { ORDERS } from '../../config/production';
import { CUSTOMERS } from '../../data/customers';
import { FISH } from '../../data/fish';
import { FORMS, type Form } from '../../data/recipes';
import { isBuilt } from '../../gameplay/construction';
import { itemName, unitPrice } from '../../gameplay/items';
import { canDeliver, orderReward, stockFor } from '../../gameplay/orders';
import { buildingIcon } from '../buildingIcon';
import { fishIcon } from '../fishIcon';
import { portrait } from '../portrait';
import { SCENES } from '../thumbs/scenes';
import { action, card, countdown, reward, stock, type PanelContext, type ToolbarPanel } from './common';

export function orderCards({ save, now }: PanelContext): string {
  if (!isBuilt(save, 'market', now)) {
    return card({ art: buildingIcon('market'), title: 'Encomendas fechadas', detail: 'Construa o Mercado para receber pedidos.', muted: true });
  }
  return save.orders
    .map((order) => {
      if (order.availableAt > now) return card({ art: SCENES.hourglass, title: 'Novo pedido', detail: 'Chega daqui a pouco', side: countdown(order.availableAt, now) });
      const customer = CUSTOMERS.find((c) => c.id === order.customerId)?.name ?? 'Morador';
      const wanted = order.lines.map((line) => {
        const species = FISH.find((f) => f.id === line.speciesId);
        if (!species || !Object.hasOwn(FORMS, line.form)) return '';
        const have = Math.min(stockFor(save, line), line.quantity);
        const name = itemName({ species, quality: 'normal', form: line.form as Form });
        return `<span class="wanted">${fishIcon(species.id)}<span>${line.quantity}× ${name} <b class="${have >= line.quantity ? 'ok' : 'missing'}">${have}/${line.quantity}</b></span></span>`;
      });
      const { coins, xp } = orderReward(order);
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

const sales = ({ save }: PanelContext): string =>
  stock(save)
    .map((i) =>
      card({
        art: fishIcon(i.species.id),
        title: `${itemName(i)} ×${i.quantity}`,
        detail: `Qualidade ${QUALITIES[i.quality].label.toLowerCase()}, ${unitPrice(i.key)} moedas cada`,
        side: action('sell', 'Vender 1', i.key) + action('sell', `Tudo (${unitPrice(i.key) * i.quantity})`, i.key, i.quantity),
      }),
    )
    .join('') || card({ art: SCENES.basket, title: 'Nada para vender', detail: 'Pesque ou mande o barco.' });

export const MARKET_PANEL: ToolbarPanel = {
  id: 'market',
  label: 'Mercado',
  icon: 'market',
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
