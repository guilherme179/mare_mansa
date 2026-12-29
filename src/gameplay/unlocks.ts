import { REEL_NAMES, ROD_NAMES } from '../data/baits';
import { BUILDINGS, type BuildingId } from '../data/buildings';
import { DECORATIONS, type DecorationId } from '../data/decorations';
import { FISH } from '../data/fish';
import { UPGRADES, type UpgradeId } from '../data/upgrades';

type Entry<K extends string, I = string> = { kind: K; id: I; name: string };
export type Unlock = Entry<'fish'> | Entry<'building', BuildingId> | (Entry<'upgrade', UpgradeId> & { tier: number }) | Entry<'decoration', DecorationId>;

/** Varas e molinetes têm nome próprio; o resto leva o número. */
function upgradeName(id: string, name: string, tier: number): string {
  const names = id === 'rod' ? ROD_NAMES : id === 'reel' ? REEL_NAMES : null;
  return names?.[tier] ?? `${name} ${'I'.repeat(tier)}`;
}

/** O que passa a estar disponível ao chegar em um nível. */
export function unlocksAt(level: number): Unlock[] {
  return [
    ...FISH.filter((f) => f.minLevel === level).map((f): Unlock => ({ kind: 'fish', id: f.id, name: f.name })),
    ...BUILDINGS.filter((b) => b.minLevel === level).map((b): Unlock => ({ kind: 'building', id: b.id, name: b.name })),
    ...UPGRADES.flatMap((u) =>
      u.tiers.flatMap((t, i): Unlock[] => (t.minLevel === level ? [{ kind: 'upgrade', id: u.id, tier: i + 1, name: upgradeName(u.id, u.name, i + 1) }] : [])),
    ),
    ...DECORATIONS.filter((d) => d.minLevel === level).map((d): Unlock => ({ kind: 'decoration', id: d.id, name: d.name })),
  ];
}
