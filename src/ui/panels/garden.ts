import type { SaveData } from '../../../shared/save';
import { GARDEN, MAX_PLOTS } from '../../config/garden';
import { BUILDINGS } from '../../data/buildings';
import { CROPS } from '../../data/crops';
import { DISHES, FISH_GROUPS, type DishDefinition } from '../../data/dishes';
import { RECIPES } from '../../data/recipes';
import { isBuilt } from '../../gameplay/construction';
import { cropOf, gardenOpen, growth, isEmpty, isRipe, nextPlot } from '../../gameplay/garden';
import { cookMs, cropsOf, dishUnlocked, fishFor, hasIngredients, nextStove } from '../../gameplay/kitchen';
import { inPantry, pantryItem } from '../../gameplay/pantry';
import { buildingIcon } from '../buildingIcon';
import { formatDuration } from '../format';
import { ICONS } from '../icons';
import { cropIcon, LOCKED_PLOT, plotIcon } from '../thumbs/crops';
import { COOKING_ICON, dishIcon, fishGroupIcon, STOVE_ICON } from '../thumbs/dishes';
import { action, buy, card, coins, countdown, locked, type PanelContext, type ToolbarPanel } from './common';

const time = (seconds: number): string => `<b>${ICONS.clock}${formatDuration(seconds * 1000)}</b>`;

/** Os canteiros como azulejos: tocar em um pronto colhe só ele. */
function plots({ save, level, now }: PanelContext): string {
  const tiles = save.garden.map((plot, i) => {
    const crop = cropOf(plot);
    const art = plotIcon(crop?.id ?? null, growth(plot, now));
    if (!crop) return `<div class="plot">${art}<small>Vazio</small></div>`;
    return isRipe(plot, now)
      ? `<button type="button" class="plot ripe" data-action="harvest" data-arg="${i}">${art}<small>Colher<span class="sr"> ${crop.name}</span></small></button>`
      : `<div class="plot">${art}<small>${countdown(plot.readyAt, now)}<span class="sr"> para ${crop.name}</span></small></div>`;
  });
  const offer = nextPlot(save);
  if (offer) {
    const early = level < offer.minLevel;
    tiles.push(
      `<button type="button" class="plot sale" data-action="buy-plot"${early || save.player.coins < offer.cost ? ' disabled' : ''}>${LOCKED_PLOT}<small><span class="sr">Novo canteiro </span>${
        early ? `Nível ${offer.minLevel}` : coins(offer.cost)
      }</small></button>`,
    );
  }
  return `<li class="plots">${tiles.join('')}</li>`;
}

function garden(context: PanelContext): string {
  const { save, level, now } = context;
  if (!gardenOpen(save)) {
    return card({ art: LOCKED_PLOT, title: 'O mato ainda está alto', detail: 'Continue pescando que a horta abre logo.', side: locked(GARDEN.minLevel), muted: true });
  }
  const ripe = save.garden.filter((p) => isRipe(p, now)).length;
  const free = save.garden.filter(isEmpty).length;
  const all = ripe > 1 ? `<li class="wide">${action('harvest', `Colher os ${ripe} prontos`)}</li>` : '';
  const seeds = CROPS.map((crop) => {
    const early = level < crop.minLevel;
    const many = Math.min(free, Math.floor(save.player.coins / crop.cost));
    return card({
      art: cropIcon(crop.id),
      title: crop.name,
      detail: `Colhe ${crop.yield} por canteiro, você tem ${inPantry(save, crop.id)}<span class="facts"><b>${coins(crop.cost)}</b>${time(crop.growSeconds)}</span>`,
      side: early
        ? locked(crop.minLevel)
        : action('plant', 'Plantar 1', crop.id, 1, !many) + (many > 1 ? action('plant', `Plantar ${many}`, crop.id, many) : ''),
      muted: early,
    });
  });
  return plots(context) + all + seeds.join('');
}

/** "2/3" em verde ou vermelho, com o desenho do ingrediente. */
const need = (art: string, name: string, have: number, wanted: number): string =>
  `<span class="wanted">${art}<span>${name} <b class="${have >= wanted ? 'ok' : 'missing'}">${Math.min(have, wanted)}/${wanted}</b></span></span>`;

const FORM_NAMES = { fresco: '', file: ' em filé', defumado: ' defumado' } as const;

function recipe(dish: DishDefinition, { save, level, now }: PanelContext): string {
  const art = dishIcon(dish.id);
  if (level < dish.minLevel) return card({ art, title: dish.name, detail: 'Receita ainda por aprender.', side: locked(dish.minLevel), muted: true });
  if (!dishUnlocked(save, dish, now)) {
    const maker = RECIPES.find((r) => r.output === dish.fish.form)?.buildingId;
    return card({ art, title: dish.name, detail: `Precisa de: ${BUILDINGS.find((b) => b.id === maker)?.name ?? 'outra construção'}.`, muted: true });
  }
  const ingredients =
    need(fishGroupIcon(dish.fish.group), FISH_GROUPS[dish.fish.group].name + FORM_NAMES[dish.fish.form], fishFor(save, dish), dish.fish.quantity) +
    cropsOf(dish)
      .map(([id, n]) => need(cropIcon(id), pantryItem(id)!.name, inPantry(save, id), n))
      .join('');
  const busy = save.kitchen.jobs.length >= save.kitchen.stoves;
  return card({
    art,
    title: dish.name,
    detail: `${ingredients}<span class="facts"><span>Vale</span><b>${coins(dish.price)}</b>${time(cookMs(save, dish, now) / 1000)}</span>`,
    side: action('cook', 'Cozinhar', dish.id, 1, busy || !hasIngredients(save, dish)),
  });
}

/** Fogões e receitas: aparece na barra e ao tocar na Cozinha. */
export function kitchenCards(context: PanelContext): string {
  const { save, now } = context;
  if (!isBuilt(save, 'kitchen', now)) {
    return card({ art: buildingIcon('kitchen'), title: 'Falta a Cozinha', detail: 'Ela fica em Construções e junta o peixe com a horta.', muted: true });
  }
  const { jobs, stoves } = save.kitchen;
  const cooking = [...jobs]
    .sort((a, b) => a.endsAt - b.endsAt)
    .map((job) => {
      const dish = DISHES.find((d) => d.id === job.dishId);
      const done = now >= job.endsAt;
      return card({
        art: dish && done ? dishIcon(dish.id) : COOKING_ICON,
        title: dish?.name ?? 'Prato',
        detail: done ? 'Está no ponto!' : 'No fogo.',
        side: done ? action('serve', 'Servir') : countdown(job.endsAt, now),
        progress: Math.min(1, (now - job.startedAt) / (job.endsAt - job.startedAt)),
      });
    });
  const idle = stoves - jobs.length;
  const offer = nextStove(save);
  const free = idle ? card({ art: STOVE_ICON, title: idle === 1 ? 'Um fogão livre' : `${idle} fogões livres`, detail: 'Escolha uma receita.' }) : '';
  const more = offer
    ? card({ art: STOVE_ICON, title: 'Mais um fogão', detail: 'Cozinhe mais pratos ao mesmo tempo.', side: buy('buy-stove', '', offer.cost, offer.minLevel, context), muted: context.level < offer.minLevel })
    : '';
  // O que dá para fazer agora vem primeiro.
  const order = (d: DishDefinition): number => (!dishUnlocked(save, d, now) ? 2 : hasIngredients(save, d) ? 0 : 1);
  return cooking.join('') + free + [...DISHES].sort((a, b) => order(a) - order(b)).map((d) => recipe(d, context)).join('') + more;
}

const readyDishes = (save: SaveData, now: number): number => save.kitchen.jobs.filter((j) => now >= j.endsAt).length;
const ripePlots = (save: SaveData, now: number): number => save.garden.filter((p) => isRipe(p, now)).length;

export const GARDEN_PANEL: ToolbarPanel = {
  id: 'garden',
  label: 'Horta',
  icon: 'garden',
  badge: ({ save, now }) => ripePlots(save, now) + readyDishes(save, now),
  initialTab: ({ save, now }) => (readyDishes(save, now) && !ripePlots(save, now) ? 'kitchen' : 'plots'),
  tabs: [
    {
      id: 'plots',
      label: 'Canteiros',
      notice: ({ save }) =>
        save.garden.length < MAX_PLOTS ? 'Plante e volte quando quiser: nada murcha.' : 'Sua horta está completa. Nada murcha.',
      render: garden,
    },
    { id: 'kitchen', label: 'Cozinha', notice: () => 'As receitas usam primeiro o peixe mais barato.', render: kitchenCards },
  ],
};
