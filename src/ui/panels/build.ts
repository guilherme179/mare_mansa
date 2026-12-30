import { workMs } from '../../gameplay/friendship';
import { BUILDINGS } from '../../data/buildings';
import { DECORATIONS } from '../../data/decorations';
import { UPGRADES, type UpgradeDefinition } from '../../data/upgrades';
import { decorationLimit } from '../../gameplay/areas';
import { canBuild, findBuilding } from '../../gameplay/construction';
import { canRenovate, isRenovating, levelOf } from '../../gameplay/renovation';
import { upgradeLevel } from '../../gameplay/upgrades';
import { buildingIcon } from '../buildingIcon';
import { formatDuration } from '../format';
import { ICONS } from '../icons';
import { boatPartIcon, type BoatPart } from '../thumbs/boat';
import { decorationIcon } from '../thumbs/decorations';
import { areaCards } from './areas';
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

function decorations(context: PanelContext): string {
  const { save, level, now } = context;
  const full = save.decorations.length >= decorationLimit(save, now);
  return DECORATIONS.map((d) => {
    const owned = save.decorations.filter((p) => p.id === d.id).length;
    return card({
      art: decorationIcon(d.id),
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
  icon: 'build',
  tabs: [
    { id: 'buildings', label: 'Prédios', notice: () => 'Escolha o que erguer e depois o terreno.', render: buildings },
    { id: 'areas', label: 'Terrenos', notice: () => 'A ilha é maior do que parece. O mato sai mesmo com o jogo fechado.', render: areaCards },
    { id: 'upgrades', label: 'Melhorias', notice: () => 'Peças para o barco. Varas e iscas ficam na Loja de Pesca.', render: upgrades },
    { id: 'decorations', label: 'Enfeites', notice: ({ save, now }) => save.decorations.length ? `Para mudar um enfeite de lugar, toque nele na vila. Você tem ${save.decorations.length} de ${decorationLimit(save, now)}.` : 'Escolha um enfeite e onde ele vai ficar.', render: decorations },
  ],
};
