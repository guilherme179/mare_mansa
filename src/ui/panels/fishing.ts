import { EXPEDITIONS } from '../../config/fishing';
import { expeditionPlan } from '../../gameplay/expedition';
import { formatDuration } from '../format';
import { activeBait } from '../../gameplay/shop';
import { expeditionIcon, RETURN_ICON } from '../thumbs/boat';
import type { SaveData } from '../../../shared/save';
import { SEAS, type SeaDefinition } from '../../config/seas';
import { FISH, type RegionId } from '../../data/fish';
import { currentSea, isSeaOpen, seaById, seaRefusal, seasonFish } from '../../gameplay/seas';
import { fishIcon } from '../fishIcon';
import { ICONS } from '../icons';
import { CHART, CHART_WINDOW, chartArt } from '../thumbs/chart';
import { SCENES } from '../thumbs/scenes';
import { seaIcon } from '../thumbs/seas';
import { baitCards } from './places';
import { action, card, coins, countdown, type PanelContext, type ToolbarPanel } from './common';

function expeditions({ save, now }: PanelContext): string {
  const trip = save.expedition;
  if (!trip) {
    return EXPEDITIONS.map((e) => {
      const plan = expeditionPlan(save, e, now);
      return card({
        art: expeditionIcon(e.id),
        title: e.label,
        detail: `Traz ${plan.catches} peixes em ${formatDuration(plan.durationMs)} min`,
        side: action('expedition', 'Partir', e.id),
      });
    }).join('');
  }
  const plan = EXPEDITIONS.find((e) => e.id === trip.durationId);
  const label = plan?.label ?? 'Expedição';
  return trip.endsAt > now
    ? card({
        art: expeditionIcon(plan?.id ?? 'curta'),
        title: label,
        detail: `O barco está no mar com espaço para ${trip.catches} peixes.`,
        side: countdown(trip.endsAt, now),
        progress: (now - trip.startedAt) / (trip.endsAt - trip.startedAt),
      })
    : card({ art: RETURN_ICON, title: label, detail: 'O barco voltou carregado!', side: action('collect', 'Recolher') });
}

/** Quem mora no mar: os já pescados em cores, os outros só em sombra. */
const dwellers = (save: SaveData, id: RegionId): string =>
  FISH.filter((f) => f.region === id)
    .map((f) => {
      const known = f.id in save.discovered;
      return `<li title="${known ? f.name : 'Ainda não descoberto'}">${fishIcon(f.id, !known)}</li>`;
    })
    .join('');

/** O mar tocado na carta: o que tem lá e o botão para ir. */
function seaCard({ save, level, now }: PanelContext, sea: SeaDefinition): string {
  const { id, name, description, minLevel, cost } = sea;
  const local = FISH.filter((f) => f.region === id);
  const found = local.filter((f) => f.id in save.discovered).length;
  const open = isSeaOpen(save, id);
  const season = open ? seasonFish(id, level, now) : null;
  const go = open
    ? action('cast', 'Pescar aqui', id) + action('send-boat', 'Mandar o barco', id).replace('"action"', '"action secondary"')
    : level < minLevel
      ? `<p class="need">${ICONS.lock}Abre no nível ${minLevel}</p>`
      : `${action('chart', `Comprar a carta ${coins(cost)}`, id, 1, seaRefusal(save, id) !== null)}`;
  return `<li class="sea-card">
    <h3>${name}</h3>
    <p>${description}</p>
    <ul class="dwellers" aria-label="Espécies descobertas: ${found} de ${local.length}">${dwellers(save, id)}</ul>
    ${season ? `<p>Nesta semana aparece mais: <b>${season.name}</b></p>` : ''}
    <div class="go">${go}</div>
  </li>`;
}

/** Carta náutica: toca-se no lugar, e não em uma lista. */
function chart(context: PanelContext): string {
  const { save, level } = context;
  const seen = seaById(context.sea ?? '') ?? currentSea(save);
  const { top, height } = CHART_WINDOW;
  const pins = SEAS.map(({ id, name, minLevel }) => {
    const { x, y } = CHART[id];
    const open = isSeaOpen(save, id);
    const state = open ? '' : level < minLevel ? `${ICONS.lock}Nível ${minLevel}` : 'À venda';
    return `<button type="button" class="pin${open ? '' : ' closed'}" data-action="see-sea" data-arg="${id}" aria-pressed="${id === seen.id}" style="left:${x / 4}%;top:${((y - top) / height) * 100}%">${seaIcon(id)}<b>${name}</b>${state && `<small>${state}</small>`}</button>`;
  }).join('');
  return `<li class="chart"><svg viewBox="0 ${top} 400 ${height}" aria-hidden="true">${chartArt()}</svg>${pins}</li>${seaCard(context, seen)}`;
}

export const FISHING_PANEL: ToolbarPanel = {
  id: 'fishing',
  label: 'Pescar',
  art: SCENES.cast,
  badge: ({ save, now }) => Number(!!save.expedition && save.expedition.endsAt <= now),
  initialTab: ({ save, now }) => (save.expedition && save.expedition.endsAt <= now ? 'boat' : 'fish'),
  tabs: [
    { id: 'fish', label: 'Onde pescar', notice: () => 'Toque em um lugar da carta.', render: chart },
    {
      id: 'boat',
      label: 'Barco',
      notice: ({ save }) => `O barco pesca sozinho em: ${currentSea(save).name}. Para mudar, toque em outro lugar da carta.`,
      render: expeditions,
    },
    {
      id: 'bait',
      label: 'Iscas',
      notice: ({ save }) => {
        const bait = activeBait(save);
        return bait ? `No anzol: ${bait.name}.` : 'Pescando sem isca.';
      },
      render: baitCards,
    },
  ],
};
