import { decorationById } from '../../config/decorations';
import { FESTIVAL } from '../../config/festivals';
import type { FestivalDefinition } from '../../data/festivals';
import { comingFestivals, festivalNow, type Edition } from '../../gameplay/calendar';
import { buyRefusal } from '../../gameplay/decorating';
import { canContribute, festivalEntry, festivalGifts, requestReward } from '../../gameplay/festivals';
import { stockFor } from '../../gameplay/orders';
import { formatDay } from '../format';
import { ICONS } from '../icons';
import { decorationIcon } from '../thumbs/decorations';
import { action, card, locked, reward, type PanelContext, type Tab } from './common';
import { describe, wantedLine } from './market';

const DAY_MS = 86_400_000;
const prizeName = (f: FestivalDefinition): string => decorationById(f.prize)!.name;

/** Botão de colocar um presente que ainda está guardado. */
export const placeGift = ({ save, now }: PanelContext, id: string): string => (buyRefusal(save, id, now) === null ? action('decorate', 'Colocar', id) : '');

function requests(context: PanelContext, { festival }: Edition): string {
  const { save, now } = context;
  const entry = festivalEntry(save, festival.id);
  if (!entry) return '';
  return entry.lines
    .map((line, i) => {
      const [name, art] = describe(line);
      if (!name) return '';
      if (entry.done[i]) return card({ art, title: `${line.quantity}× ${name}`, detail: '<b class="ok">Já está na mesa da festa</b>', side: `<span class="ok">${ICONS.check}</span>` });
      const { coins, xp } = requestReward(line);
      return card({
        art,
        title: name,
        detail: `${wantedLine('', '', Math.min(stockFor(save, line), line.quantity), line.quantity)}${reward('Rende', coins, xp)}`,
        side: action('contribute', 'Entregar', `${festival.id}|${i}`, 1, !canContribute(save, festival.id, i, now)),
      });
    })
    .join('');
}

function current(context: PanelContext, edition: Edition): string {
  const { festival, endsAt } = edition;
  const entry = festivalEntry(context.save, festival.id);
  const art = decorationIcon(festival.prize);
  if (!entry) return card({ art, title: festival.name, detail: `${festival.text}<br>No nível ${FESTIVAL.minLevel} a festa conta com você.`, side: locked(FESTIVAL.minLevel) });
  const done = entry.done.filter(Boolean).length;
  const need = entry.lines.length;
  const complete = done >= need;
  return (
    card({
      art,
      title: festival.name,
      detail: `${festival.text}<br>${complete ? `<b class="ok">Festa completa!</b> ${prizeName(festival)} é da vila.` : `Ajude com tudo e ganhe: ${prizeName(festival)}.`} O barco fica até ${formatDay(endsAt - DAY_MS)}.`,
      progress: done / need,
      side: placeGift(context, festival.prize),
    }) + requests(context, edition)
  );
}

function coming({ save }: PanelContext, { festival, startsAt, endsAt }: Edition): string {
  const gifts = festivalGifts(save, festival.id);
  return card({
    art: decorationIcon(festival.prize),
    title: festival.name,
    detail: `De ${formatDay(startsAt)} a ${formatDay(endsAt - DAY_MS)}${gifts ? `<br><b class="ok">Você tem ${gifts === 1 ? 'uma lembrança' : `${gifts} lembranças`}</b>` : ''}`,
    muted: !gifts,
  });
}

/** O ano da vila: a festa de agora com os pedidos dela, e as próximas. */
export const FESTIVALS_TAB: Tab = {
  id: 'festivals',
  label: 'Festas',
  notice: ({ now }) => (festivalNow(now) ? 'O Barco da Festa está no cais! O que faltar fica guardado para o ano que vem.' : 'O Barco da Festa vai de porto em porto e sempre volta.'),
  render(context) {
    const now = festivalNow(context.now);
    return (now ? current(context, now) : '') + comingFestivals(context.now).filter((e) => e.festival !== now?.festival).map((e) => coming(context, e)).join('');
  },
};

/** Pedidos da festa que já dá para entregar. */
export function festivalBadge({ save, now }: PanelContext): number {
  const id = festivalNow(now)?.festival.id;
  return id ? (festivalEntry(save, id)?.lines.filter((_, i) => canContribute(save, id, i, now)).length ?? 0) : 0;
}
