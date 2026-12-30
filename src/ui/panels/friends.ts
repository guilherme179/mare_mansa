import { FRIENDSHIP, MAX_HEARTS } from '../../config/friendship';
import type { ResidentId } from '../../data/friends';
import { GIFT_DECORATIONS, type DecorationId } from '../../data/decorations';
import { RESIDENTS } from '../../data/residents';
import { canGift, friendInfo, friendOf, giftOptions, heartProgress, heartsOf, livesHere, perk, type Gift } from '../../gameplay/friendship';
import { pantryItem } from '../../gameplay/pantry';
import { FISH } from '../../data/fish';
import { SITE_ICON } from '../buildingIcon';
import { fishIcon } from '../fishIcon';
import { HEART } from '../icons';
import { pantryIcon } from '../pantryIcon';
import { portrait } from '../portrait';
import { SCENES } from '../thumbs/scenes';
import { decorationIcon } from '../thumbs/decorations';
import { action, card, type Panel, type PanelContext } from './common';
import { placeGift } from './festivals';

/** Corações cheios e vazios; o leitor de tela ouve o número. */
export const hearts = (count: number): string =>
  `<span class="hearts">${Array.from({ length: MAX_HEARTS }, (_, i) => `<i class="${i < count ? 'on' : ''}">${HEART}</i>`).join('')}<span class="sr">${count} de ${MAX_HEARTS} corações</span></span>`;

const itemArt = (id: string): string => (FISH.some((f) => f.id === id) ? fishIcon(id) : pantryIcon(id));
const loveName = (id: string): string => FISH.find((f) => f.id === id)?.name ?? pantryItem(id)?.name ?? id;

/** A ajuda de agora ou, antes dela, quando começa. */
function perkText({ save }: PanelContext, id: ResidentId): string {
  const { text, values } = friendInfo(id)!.perk;
  const now = perk(save, id);
  return now ? text(Math.round(now * 100)) : `Com ${FRIENDSHIP.perkHearts[0]} corações: ${text(Math.round(values[0] * 100)).toLowerCase()}`;
}

export const friendCards = (context: PanelContext): string =>
  RESIDENTS.map((r) => {
    const { save, now } = context;
    if (!livesHere(save, r.id, now)) {
      return card({ art: SITE_ICON, title: 'Alguém vai chegar', detail: 'Construa a Casa de Pescador para ter um vizinho novo.', muted: true });
    }
    return card({
      art: portrait(r.id),
      title: r.name,
      detail: `${hearts(heartsOf(save, r.id))}${canGift(save, r.id, now) ? 'Ainda não ganhou presente hoje' : 'Já ganhou presente hoje'}`,
      side: action('friend', 'Visitar', r.id),
    });
  }).join('');

function summary(context: PanelContext, id: ResidentId): string {
  const { save } = context;
  const count = heartsOf(save, id);
  const known = friendOf(save, id).tastes;
  return card({
    title: RESIDENTS.find((r) => r.id === id)!.role,
    detail: `${hearts(count)}${perkText(context, id)}<span class="tastes">${friendInfo(id)!
      .loves.map(({ id: love }) => (known.includes(love) ? `<i title="${loveName(love)}">${itemArt(love)}<span class="sr">Adora ${loveName(love)}</span></i>` : '<i class="unknown">?<span class="sr">Gosto ainda não descoberto</span></i>'))
      .join('')}</span>`,
    progress: count === MAX_HEARTS ? undefined : heartProgress(save, id),
  });
}

/** Primeiro o que a pessoa já mostrou que adora; o gosto novo só se descobre dando. */
function gifts(context: PanelContext, id: ResidentId): string {
  const { save, now } = context;
  if (!canGift(save, id, now)) return card({ art: SCENES.hourglass, title: 'O presente de hoje já foi', detail: 'Amanhã você pode levar outro.' });
  const { tastes } = friendOf(save, id);
  const order = (g: Gift): number => (tastes.includes(g.id) ? 0 : 1);
  return (
    giftOptions(save, id)
      .sort((a, b) => order(a) - order(b))
      .map((g) =>
        card({ art: itemArt(g.id), tile: true, count: g.quantity, title: g.name, detail: tastes.includes(g.id) ? '<b class="ok">Adora!</b>' : '', side: action('gift', 'Dar', `${id}|${g.key}`) }),
      )
      .join('') || card({ art: SCENES.basket, title: 'Nada para levar', detail: 'Pesque, colha ou cozinhe alguma coisa.' })
  );
}

/** O enfeite que só este amigo dá, junto do último capítulo. */
function keepsake(context: PanelContext, id: ResidentId): string {
  const gift = GIFT_DECORATIONS.find((d) => 'friend' in d.gift && d.gift.friend === id);
  if (!gift || heartsOf(context.save, id) < MAX_HEARTS) return '';
  return card({ art: decorationIcon(gift.id as DecorationId), title: gift.name, detail: 'Um presente para a vila lembrar desta amizade.', side: placeGift(context, gift.id) || '<small>Na vila</small>' });
}

function story(context: PanelContext, id: ResidentId): string {
  const { save } = context;
  const count = heartsOf(save, id);
  const chapters = friendInfo(id)!.story;
  // O capítulo mais novo vem primeiro.
  const told = chapters.slice(0, count).map((c, i) => `<li class="chapter"><small>Capítulo ${i + 1}</small><strong>${c.title}</strong><p>${c.text}</p></li>`).reverse();
  const next = count < chapters.length ? card({ art: `<span class="hearts big"><i class="on">${HEART}</i></span>`, title: `Capítulo ${count + 1}`, detail: count === chapters.length - 1 ? 'Mais um coração, o fim da história e um presente para a vila.' : 'Mais um coração e a conversa continua.', muted: true }) : '';
  return keepsake(context, id) + next + told.join('');
}

/** Aberto pela conversa com o morador ou pela lista de Moradores. */
export function friendPanel(id: string): Panel | null {
  const resident = RESIDENTS.find((r) => r.id === id);
  if (!resident || !friendInfo(id)) return null;
  const friend = id as ResidentId;
  return {
    id: `friend:${id}`,
    label: resident.name,
    art: portrait(friend),
    tabs: [
      { id: 'gift', label: 'Presente', notice: () => 'Um presente por dia. Pratos e peixes excelentes agradam sempre.', render: (c) => summary(c, friend) + gifts(c, friend) },
      { id: 'story', label: 'História', notice: () => 'Cada coração traz um pedaço da história.', render: (c) => story(c, friend) },
    ],
  };
}
