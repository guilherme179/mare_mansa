import type { SaveData } from '../../shared/save';
import { EXPEDITIONS, QUALITIES } from '../config/fishing';
import { BUILDINGS } from '../data/buildings';
import { FISH } from '../data/fish';
import { remainingMs } from '../gameplay/expedition';
import { parseItem, unitPrice } from '../gameplay/items';
import { formatDuration } from './format';
import type { IconName } from './icons';

export interface PanelContext {
  save: SaveData;
  level: number;
  now: number;
}

export interface PanelDefinition {
  id: 'build' | 'inventory' | 'market' | 'fishing';
  label: string;
  icon: IconName;
  notice(context: PanelContext): string;
  /** Só interpola dados do jogo: chaves do save passam por `parseItem` antes. */
  render(context: PanelContext): string;
}

const card = (title: string, detail: string, side: string): string =>
  `<li class="card"><strong>${title}</strong><span>${detail}</span><em>${side}</em></li>`;

const action = (name: string, label: string, arg = '', quantity = 1): string =>
  `<button type="button" class="action" data-action="${name}" data-arg="${arg}" data-quantity="${quantity}">${label}</button>`;

const stock = (save: SaveData) =>
  Object.entries(save.inventory).flatMap(([key, quantity]) => {
    const item = parseItem(key);
    return item && quantity > 0 ? [{ key, quantity, ...item }] : [];
  });

function expeditionCards({ save, now }: PanelContext): string {
  const trip = save.expedition;
  if (!trip) {
    return EXPEDITIONS.map((e) =>
      card(e.label, `${formatDuration(e.durationMs)} min · ${e.catches} peixes`, action('expedition', 'Partir', e.id)),
    ).join('');
  }
  const left = remainingMs(save, now);
  const label = EXPEDITIONS.find((e) => e.id === trip.durationId)?.label ?? 'Expedição';
  return left > 0
    ? card(label, 'O barco está no mar.', `<b data-countdown>${formatDuration(left)}</b>`)
    : card(label, 'O barco voltou carregado!', action('collect', 'Recolher'));
}

export const PANELS: readonly PanelDefinition[] = [
  {
    id: 'build',
    label: 'Construções',
    icon: 'build',
    notice: () => 'Prévia: a construção chega na Fase 3.',
    render: ({ level }) =>
      BUILDINGS.map((b) =>
        card(b.name, b.description, level < b.minLevel ? `Nível ${b.minLevel} · ${b.cost} moedas` : `${b.cost} moedas · em breve`),
      ).join(''),
  },
  {
    id: 'inventory',
    label: 'Inventário',
    icon: 'inventory',
    notice: ({ save }) =>
      stock(save).length ? 'Seu pescado. Venda no mercado.' : 'Seu inventário está vazio. Vá pescar!',
    render: ({ save }) =>
      stock(save)
        .map((i) => card(i.species.name, `Qualidade ${QUALITIES[i.quality].label.toLowerCase()} · ${i.species.rarity}`, `×${i.quantity}`))
        .join(''),
  },
  {
    id: 'market',
    label: 'Mercado',
    icon: 'market',
    notice: ({ save }) => (stock(save).length ? 'Venda direta do pescado.' : 'Nada para vender ainda. Preços de referência:'),
    render: ({ save }) => {
      const items = stock(save);
      if (!items.length) return FISH.map((f) => card(f.name, `Raridade: ${f.rarity}`, `${f.basePrice} moedas`)).join('');
      return items
        .map((i) =>
          card(
            `${i.species.name} ×${i.quantity}`,
            `${QUALITIES[i.quality].label} · ${unitPrice(i.key)} moedas cada`,
            action('sell', 'Vender 1', i.key) + action('sell', `Tudo (${unitPrice(i.key) * i.quantity})`, i.key, i.quantity),
          ),
        )
        .join('');
    },
  },
  {
    id: 'fishing',
    label: 'Pescar',
    icon: 'fishing',
    notice: () => 'Região: costa rasa.',
    render: (context) =>
      card('Pesca ativa', 'Fisgue no cais. Habilidade melhora a qualidade.', action('cast', 'Lançar')) + expeditionCards(context),
  },
];
