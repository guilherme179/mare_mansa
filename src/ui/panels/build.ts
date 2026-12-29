import { BUILDINGS } from '../../data/buildings';
import { DECORATIONS } from '../../data/decorations';
import { UPGRADES } from '../../data/upgrades';
import { canBuild, findBuilding } from '../../gameplay/construction';
import { upgradeLevel } from '../../gameplay/upgrades';
import { formatDuration } from '../format';
import { action, card, countdown, type PanelContext, type ToolbarPanel } from './common';

const buy = (name: string, id: string, cost: number, minLevel: number, { save, level }: PanelContext): string =>
  level < minLevel
    ? `<small>Nível ${minLevel}</small>`
    : action(name, `${cost} moedas`, id, 1, save.player.coins < cost);

function buildings(context: PanelContext): string {
  const { save, level, now } = context;
  return BUILDINGS.map((b) => {
    const placed = findBuilding(save, b.id);
    if (placed) {
      const busy = placed.readyAt > now;
      return card({
        title: b.name,
        detail: busy ? 'Em obras.' : b.description,
        side: busy ? countdown(placed.readyAt, now) : action('open', 'Abrir', placed.lotId),
      });
    }
    const locked = level < b.minLevel;
    return card({
      title: b.name,
      detail: `${b.description}<br>Custa ${b.cost} moedas e leva ${formatDuration(b.buildSeconds * 1000)} min`,
      side: locked ? `<small>Nível ${b.minLevel}</small>` : action('place', 'Construir', b.id, 1, !!canBuild(save, b.id)),
      muted: locked,
    });
  }).join('');
}

function upgrades(context: PanelContext): string {
  // Vara e molinete são vendidos na Loja de Pesca.
  return UPGRADES.filter((u) => u.id === 'engine' || u.id === 'hold').map((u) => {
    const owned = upgradeLevel(context.save, u.id);
    const next = u.tiers[owned];
    return card({
      title: `${u.name} <small>${'★'.repeat(owned)}${'☆'.repeat(u.tiers.length - owned)}</small>`,
      detail: u.effect,
      side: next ? buy('upgrade', u.id, next.cost, next.minLevel, context) : '<small>Máximo</small>',
    });
  }).join('');
}

function decorations(context: PanelContext): string {
  return DECORATIONS.map((d) =>
    card({
      title: d.name,
      side: context.save.decorations.includes(d.id) ? '<small>Na vila ✓</small>' : buy('decorate', d.id, d.cost, d.minLevel, context),
      muted: context.level < d.minLevel,
    }),
  ).join('');
}

export const BUILD_PANEL: ToolbarPanel = {
  id: 'build',
  label: 'Construções',
  icon: 'build',
  tabs: [
    { id: 'buildings', label: 'Prédios', notice: () => 'Escolha o que erguer e depois o terreno.', render: buildings },
    { id: 'upgrades', label: 'Melhorias', notice: () => 'Peças para o barco. Varas e iscas ficam na Loja de Pesca.', render: upgrades },
    { id: 'decorations', label: 'Enfeites', notice: () => 'Deixe a vila com a sua cara.', render: decorations },
  ],
};
