import { workMs } from '../../gameplay/friendship';
import { BUILDINGS } from '../../data/buildings';
import { DECORATIONS, type DecorationDefinition, type DecorationId } from '../../data/decorations';
import { FESTIVALS } from '../../data/festivals';
import { RESIDENTS } from '../../data/residents';
import { UPGRADES, type UpgradeDefinition } from '../../data/upgrades';
import { MAX_HEARTS } from '../../config/friendship';
import { decorationLimit } from '../../gameplay/areas';
import { copiesOf } from '../../gameplay/decorating';
import { canBuild, findBuilding } from '../../gameplay/construction';
import { canRenovate, isRenovating, levelOf } from '../../gameplay/renovation';
import { upgradeLevel } from '../../gameplay/upgrades';
import { buildingIcon } from '../buildingIcon';
import { formatDuration } from '../format';
import { ICONS } from '../icons';
import { boatPartIcon, type BoatPart } from '../thumbs/boat';
import { decorationIcon } from '../thumbs/decorations';
import { areaCards } from './areas';
import { roadsCard } from './roads';
import { action, buy, card, coins, countdown, locked, type PanelContext, type ToolbarPanel } from './common';

function buildings(context: PanelContext): string {
  const { save, level, now } = context;
  return BUILDINGS.map((b) => {
    const placed = findBuilding(save, b.id);
    if (placed) {
      const busy = placed.readyAt > now;
      return card({
        art: buildingIcon(b.id),
        title: busy ? b.name : `${b.name} <small>Nível ${levelOf(placed, now)}</small>`,
        detail: busy ? 'Em obras.' : isRenovating(placed, now) ? 'Em reforma, funcionando.' : canRenovate(save, placed, now) ? '<b class="ok">Dá para reformar!</b>' : b.description,
        side: busy ? countdown(placed.readyAt, now) : action('open', 'Abrir', placed.lotId),
      });
    }
    const tooEarly = level < b.minLevel;
    const short = tooEarly ? 0 : Math.max(0, b.cost - save.player.coins);
    return card({
      art: buildingIcon(b.id),
      title: b.name,
      detail: `${b.description}<span class="facts"><b>${coins(b.cost)}</b><b>${ICONS.clock}${formatDuration(workMs(save, b.buildSeconds))}<span class="sr"> minutos de obra</span></b></span>${
        short ? `<b class="missing">Faltam ${short.toLocaleString('pt-BR')} moedas</b>` : ''
      }`,
      side: tooEarly ? locked(b.minLevel) : action('place', 'Construir', b.id, 1, !!canBuild(save, b.id)),
      muted: tooEarly,
    });
  }).join('');
}

function upgrades(context: PanelContext): string {
  // Vara e molinete são vendidos na Loja de Pesca.
  return UPGRADES.filter((u): u is UpgradeDefinition & { id: BoatPart } => u.id !== 'rod' && u.id !== 'reel').map((u) => {
    const owned = upgradeLevel(context.save, u.id);
    const next = u.tiers[owned];
    return card({
      art: boatPartIcon(u.id),
      title: `${u.name} <small>${'★'.repeat(owned)}${'☆'.repeat(u.tiers.length - owned)}</small>`,
      detail: u.effect,
      side: next ? buy('upgrade', u.id, next.cost, next.minLevel, context) : '<small>Máximo</small>',
    });
  }).join('');
}

/** De onde vem um presente. */
function origin({ gift }: DecorationDefinition): string {
  if (!gift) return '';
  if ('festival' in gift) return `Prêmio da festa: ${FESTIVALS.find((f) => f.id === gift.festival)!.name}`;
  return `Presente de ${RESIDENTS.find((r) => r.id === gift.friend)!.name}, com ${MAX_HEARTS} corações`;
}

function decorations(context: PanelContext): string {
  const { save, level, now } = context;
  const full = save.decorations.length >= decorationLimit(save, now);
  /** Presentes esperando um lugar vêm antes de tudo; os que faltam ganhar, no fim. */
  const waiting = (d: DecorationDefinition): boolean => !!d.gift && copiesOf(save, d.id) > placed(d.id);
  const placed = (id: string): number => save.decorations.filter((p) => p.id === id).length;
  const rank = (d: DecorationDefinition): number => (!d.gift ? 1 : waiting(d) ? 0 : 2);
  const all: readonly (DecorationDefinition & { id: DecorationId })[] = DECORATIONS;
  return [...all].sort((a, b) => rank(a) - rank(b)).map((d) => {
    const owned = placed(d.id);
    if (d.gift) {
      return card({
        art: decorationIcon(d.id),
        tile: true,
        title: d.name,
        detail: owned ? `${owned} na vila` : origin(d),
        side: !waiting(d) ? '' : full ? '<small>Vila cheia</small>' : action('decorate', 'Colocar', d.id),
        muted: !copiesOf(save, d.id),
      });
    }
    return card({
      art: decorationIcon(d.id),
      tile: true,
      title: d.name,
      detail: owned ? `${owned} na vila` : '',
      side: full && level >= d.minLevel ? '<small>Vila cheia</small>' : buy('decorate', d.id, d.cost, d.minLevel, context),
      muted: level < d.minLevel,
    });
  }).join('');
}

export const BUILD_PANEL: ToolbarPanel = {
  id: 'build',
  label: 'Construções',
  art: buildingIcon('cottage'),
  tabs: [
    { id: 'buildings', label: 'Prédios', notice: () => 'Escolha o que erguer e depois o terreno.', render: buildings },
    { id: 'areas', label: 'Terrenos', notice: () => 'A ilha é maior do que parece. As obras seguem mesmo com o jogo fechado.', render: (context) => roadsCard(context) + areaCards(context) },
    { id: 'upgrades', label: 'Melhorias', notice: () => 'Peças para o barco. Varas e iscas ficam na Loja de Pesca.', render: upgrades },
    { id: 'decorations', label: 'Enfeites', notice: ({ save, now }) => save.decorations.length ? `Para mudar um enfeite de lugar, toque nele na vila. Você tem ${save.decorations.length} de ${decorationLimit(save, now)}.` : 'Escolha um enfeite e onde ele vai ficar.', render: decorations },
  ],
};
