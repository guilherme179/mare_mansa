import { EXPEDITIONS } from '../../config/fishing';
import { expeditionPlan } from '../../gameplay/expedition';
import { formatDuration } from '../format';
import { activeBait } from '../../gameplay/shop';
import { expeditionIcon, RETURN_ICON } from '../thumbs/boat';
import { SCENES } from '../thumbs/scenes';
import { baitCards } from './places';
import { action, card, countdown, type PanelContext, type ToolbarPanel } from './common';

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

export const FISHING_PANEL: ToolbarPanel = {
  id: 'fishing',
  label: 'Pescar',
  icon: 'fishing',
  badge: ({ save, now }) => Number(!!save.expedition && save.expedition.endsAt <= now),
  tabs: [
    {
      id: 'fish',
      label: 'Costa rasa',
      notice: () => 'Pesque no cais ou mande o barco.',
      render: (context) =>
        card({ art: SCENES.cast, title: 'Pesca ativa', detail: 'Habilidade melhora a qualidade.', side: action('cast', 'Lançar') }) +
        expeditions(context),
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
