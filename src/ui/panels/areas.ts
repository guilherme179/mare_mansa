import { AREA_DECORATIONS, AREAS, type AreaDefinition } from '../../config/areas';
import { LAYOUT } from '../../config/world';
import { areaById, areaRefusal, clearing, isAreaOpen } from '../../gameplay/areas';
import { formatDuration } from '../format';
import { ICONS } from '../icons';
import { areaIcon, WILD_ICON } from '../thumbs/areas';
import { action, card, coins, countdown, locked, type Panel, type PanelContext } from './common';

function areaCard(area: (typeof AREAS)[number], { save, level, now }: PanelContext): string {
  const { id, name, description, cost, minLevel, clearSeconds }: AreaDefinition & { id: typeof area.id } = area;
  const look = `<button type="button" class="action secondary" data-action="see-area" data-arg="${id}">Ver</button>`;
  if (isAreaOpen(save, id, now)) return card({ art: areaIcon(id), title: name, detail: description, side: look });
  const until = save.areas[id];
  if (until !== undefined) {
    return card({ art: WILD_ICON, title: name, detail: 'O Tonho está abrindo o caminho.', side: countdown(until, now) + look, progress: clearing(save, id, now) });
  }
  const early = level < minLevel;
  const lots = LAYOUT.lots.filter((l) => l.area === id).length;
  const short = early ? 0 : Math.max(0, cost - save.player.coins);
  return card({
    art: early ? WILD_ICON : areaIcon(id),
    title: name,
    detail: `${description}<br>${lots} terrenos e lugar para mais ${AREA_DECORATIONS} enfeites<span class="facts"><b>${coins(cost)}</b><b>${ICONS.clock}${formatDuration(clearSeconds * 1000)}<span class="sr"> para limpar</span></b></span>${
      short ? `<b class="missing">Faltam ${short.toLocaleString('pt-BR')} moedas</b>` : ''
    }`,
    side: (early ? locked(minLevel) : action('clear-area', 'Abrir', id, 1, !!areaRefusal(save, id))) + look,
    muted: early,
  });
}

export const areaCards = (context: PanelContext): string => AREAS.map((a) => areaCard(a, context)).join('');

/** Aberto ao tocar na placa de uma área. */
export function areaPanel(id: string): Panel | null {
  const area = areaById(id);
  if (!area) return null;
  return { id: `area:${id}`, label: area.name, art: WILD_ICON, tabs: [{ id: 'area', label: '', notice: () => 'Mata fechada. Pagando a limpeza, a vila ganha este pedaço.', render: (context) => areaCard(area, context) }] };
}
