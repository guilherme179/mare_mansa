import type { PlacedBuilding, SaveData } from '../../../shared/save';
import { QUALITIES } from '../../config/fishing';
import { BUILDINGS } from '../../data/buildings';
import { RECIPES } from '../../data/recipes';
import { stockCount, storageCapacity } from '../../gameplay/construction';
import { incomeState } from '../../gameplay/income';
import { batchSize } from '../../gameplay/production';
import { itemKey, itemName, parseItem, unitPrice } from '../../gameplay/items';
import { SITE_ICON } from '../buildingIcon';
import { fishIcon } from '../fishIcon';
import { formatDuration } from '../format';
import { SCENES } from '../thumbs/scenes';
import { action, card, countdown, stock, type Panel, type PanelContext } from './common';
import { kitchenCards } from './garden';
import { orderCards } from './market';
import { renovationCards } from './renovation';

function production(placed: PlacedBuilding, { save, now }: PanelContext): string {
  const recipe = RECIPES.find((r) => r.buildingId === placed.buildingId);
  if (!recipe) return '';
  const { job } = placed;
  if (job) {
    const output = parseItem(job.output);
    const total = job.quantity * recipe.secondsPerUnit * 1000;
    return card({
      art: output ? fishIcon(output.species.id) : '',
      title: output ? `${job.quantity}× ${itemName(output)}` : 'Produção',
      detail: job.endsAt > now ? 'Produzindo…' : 'Pronto!',
      side: job.endsAt > now ? countdown(job.endsAt, now) : action('gather', 'Recolher', placed.lotId),
      progress: Math.min(1, 1 - (job.endsAt - now) / total),
    });
  }
  return (
    stock(save)
      .filter((i) => i.form === 'fresco')
      .map((i) => {
        const batch = Math.min(i.quantity, batchSize(placed, now));
        const price = unitPrice(itemKey(i.species.id, i.quality, recipe.output));
        const time = formatDuration(recipe.secondsPerUnit * 1000);
        const arg = `${placed.lotId}|${i.key}`;
        return card({
          art: fishIcon(i.species.id),
          title: `${i.species.name} ×${i.quantity}`,
          detail: `Qualidade ${QUALITIES[i.quality].label.toLowerCase()}<br>Passa de ${unitPrice(i.key)} para ${price} moedas em ${time} min`,
          side: action('produce', 'Fazer 1', arg) + (batch > 1 ? action('produce', `Fazer ${batch}`, arg, batch) : ''),
        });
      })
      .join('') || card({ art: SCENES.basket, title: 'Sem peixe fresco', detail: 'Pesque para produzir.' })
  );
}

function income(placed: PlacedBuilding, { save, now }: PanelContext): string {
  const state = incomeState(save, placed, now)!;
  const full = state.amount >= state.cap;
  return (
    card({
      art: full ? SCENES.safeFull : SCENES.safe,
      title: `<span data-income="${placed.lotId}">${state.amount}</span> moedas no cofre`,
      detail: `Rende ${state.perHour} por hora e guarda até ${state.cap}`,
      side: action('income', 'Recolher', placed.lotId, 1, !state.amount),
      progress: state.amount / state.cap,
    }) +
    card({
      art: SCENES.hourglass,
      title: full ? 'Cofre cheio' : 'O cofre enche em',
      detail: full ? 'Recolha para voltar a render.' : '',
      side: full ? '' : countdown(state.fullAt, now),
    })
  );
}

const find = (save: SaveData, lotId: string) => save.buildings.find((b) => b.lotId === lotId);
const definition = (save: SaveData, lotId: string) => BUILDINGS.find((b) => b.id === find(save, lotId)?.buildingId);

export const buildingName = (save: SaveData, lotId: string): string => definition(save, lotId)?.name ?? 'Construção';

/** Painel aberto ao clicar em uma construção. */
export function buildingPanel(lotId: string): Panel {
  return {
    id: `lot:${lotId}`,
    label: 'Construção',
    tabs: [
      {
        id: 'main',
        label: 'Dia a dia',
        notice: ({ save }) => definition(save, lotId)?.description ?? '',
        render: (context) => {
          const { save, now } = context;
          const placed = find(save, lotId);
          const info = definition(save, lotId);
          if (!placed || !info) return '';
          if (placed.readyAt > now) {
            return card({
              art: SITE_ICON,
              title: info.name,
              detail: 'Em obras.',
              side: countdown(placed.readyAt, now),
              progress: 1 - (placed.readyAt - now) / (info.buildSeconds * 1000),
            });
          }
          if (placed.buildingId === 'market') return orderCards(context);
          if (placed.buildingId === 'kitchen') return kitchenCards(context);
          if (placed.buildingId === 'warehouse') {
            const used = stockCount(save);
            const capacity = storageCapacity(save, now);
            return card({ art: SCENES.stock, title: 'Estoque', detail: `${used} de ${capacity}`, progress: Math.min(1, used / capacity) });
          }
          return info.income ? income(placed, context) : production(placed, context);
        },
      },
      {
        id: 'renovation',
        label: 'Reforma',
        notice: () => 'A construção continua funcionando durante a reforma.',
        render: (context) => {
          const placed = find(context.save, lotId);
          if (!placed) return '';
          if (placed.readyAt > context.now) return card({ art: SITE_ICON, title: 'Primeiro, a obra', detail: 'Dá para reformar assim que ela terminar.' });
          return renovationCards(placed, context);
        },
      },
    ],
  };
}
