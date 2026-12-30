import { EXPEDITIONS } from '../../config/fishing';
import { expeditionPlan } from '../../gameplay/expedition';
import { formatDuration } from '../format';
import { activeBait } from '../../gameplay/shop';
import { expeditionIcon, RETURN_ICON } from '../thumbs/boat';
import { SEAS } from '../../config/seas';
import { FISH } from '../../data/fish';
import { currentSea, isSeaOpen, seaRefusal, seasonFish } from '../../gameplay/seas';
import { SCENES } from '../thumbs/scenes';
import { seaIcon } from '../thumbs/seas';
import { baitCards } from './places';
import { action, card, coins, countdown, locked, type PanelContext, type ToolbarPanel } from './common';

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

/** Onde se pesca agora, com o peixe da semana. */
function here({ save, level, now }: PanelContext): string {
  const sea = currentSea(save);
  const season = seasonFish(sea.id, level, now);
  return card({
    art: seaIcon(sea.id),
    title: sea.name,
    detail: season ? `Temporada: <b>${season.name}</b> aparece mais esta semana.` : sea.description,
    side: action('cast', 'Lançar'),
  });
}

const seas = ({ save, level }: PanelContext): string =>
  SEAS.map((sea) => {
    const { id, name, description, minLevel, cost } = sea;
    const local = FISH.filter((f) => f.region === id);
    const found = local.filter((f) => f.id in save.discovered).length;
    const open = isSeaOpen(save, id);
    const early = level < minLevel;
    return card({
      art: seaIcon(id),
      title: name,
      detail: `${description}<br>${open ? `Espécies descobertas: ${found} de ${local.length}` : `${local.length} espécies para descobrir`}`,
      side: open
        ? currentSea(save).id === id
          ? '<small class="ok">Você está aqui</small>'
          : action('sea', 'Ir', id)
        : early
          ? locked(minLevel)
          : action('chart', coins(cost), id, 1, seaRefusal(save, id) !== null),
      muted: early,
    });
  }).join('');

export const FISHING_PANEL: ToolbarPanel = {
  id: 'fishing',
  label: 'Pescar',
  art: SCENES.cast,
  badge: ({ save, now }) => Number(!!save.expedition && save.expedition.endsAt <= now),
  tabs: [
    {
      id: 'fish',
      label: 'Pescar',
      notice: () => 'Pesque você, que habilidade melhora a qualidade, ou mande o barco.',
      render: (context) => here(context) + expeditions(context),
    },
    { id: 'seas', label: 'Mares', notice: () => 'A carta náutica abre um mar para sempre. O barco também vai para lá.', render: seas },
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
