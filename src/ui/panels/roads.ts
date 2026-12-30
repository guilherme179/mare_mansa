import { ROADS } from '../../config/roads';
import { workMs } from '../../gameplay/friendship';
import { areRoadsBusy, nextRoads, roadLevel, roadsOf, roadsRefusal } from '../../gameplay/roads';
import { formatDuration } from '../format';
import { ICONS } from '../icons';
import { roadsIcon } from '../thumbs/roads';
import { action, card, coins, countdown, locked, type PanelContext } from './common';

const percent = (bonus: number): string => `${Math.round(bonus * 100)}%`;

export function roadsCard({ save, level, now }: PanelContext): string {
  const current = roadsOf(save, now);
  const title = `Estradas <small>${current.name}</small>`;
  const art = roadsIcon(roadLevel(save, now));
  if (areRoadsBusy(save, now)) {
    const coming = ROADS[save.roads.level - 1]!;
    const total = workMs(save, coming.seconds);
    return card({ art, title, detail: `O Tonho está trocando o piso para ${coming.name.toLowerCase()}.`, side: countdown(save.roads.upgradedAt, now), progress: Math.min(1, Math.max(0, 1 - (save.roads.upgradedAt - now) / total)) });
  }
  const next = nextRoads(save);
  if (!next) return card({ art, title, detail: `${current.description} As encomendas pagam ${percent(current.bonus)} a mais.`, side: '<small>Máximo</small>' });
  const early = level < next.minLevel;
  const short = early ? 0 : Math.max(0, next.cost - save.player.coins);
  return card({
    art: roadsIcon(save.roads.level + 1),
    title,
    detail: `Próximo piso: ${next.name}. ${next.description} As encomendas passam a pagar ${percent(next.bonus)} a mais.<span class="facts"><b>${coins(next.cost)}</b><b>${ICONS.clock}${formatDuration(workMs(save, next.seconds))}<span class="sr"> de obra</span></b></span>${
      short ? `<b class="missing">Faltam ${short.toLocaleString('pt-BR')} moedas</b>` : ''
    }`,
    side: early ? locked(next.minLevel) : action('improve-roads', 'Melhorar', '', 1, !!roadsRefusal(save, now)),
  });
}
