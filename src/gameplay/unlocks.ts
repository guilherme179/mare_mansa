import { AREAS, type AreaId } from '../config/areas';
import { REEL_NAMES, ROD_NAMES } from '../data/baits';
import { BUILDINGS, type BuildingId } from '../data/buildings';
import { ROADS } from '../config/roads';
import { RENOVATIONS } from '../config/buildingLevels';
import { GARDEN, KITCHEN } from '../config/garden';
import { CROPS, type CropId } from '../data/crops';
import { DISHES, type DishId } from '../data/dishes';
import { SEAS } from '../config/seas';
import { SHOP_DECORATIONS, type DecorationId } from '../data/decorations';
import { FISH, type RegionId } from '../data/fish';
import { UPGRADES, type UpgradeId } from '../data/upgrades';

type Entry<K extends string, I = string> = { kind: K; id: I; name: string };
export type Unlock = Entry<'fish'> | Entry<'building', BuildingId> | (Entry<'upgrade', UpgradeId> & { tier: number }) | Entry<'decoration', DecorationId> | Entry<'crop', CropId> | Entry<'dish', DishId> | Entry<'renovation', BuildingId> | Entry<'area', AreaId> | Entry<'sea', RegionId> | (Entry<'roads'> & { tier: number }) | Entry<'plot'> | Entry<'stove'>;

/** Varas e molinetes têm nome próprio; o resto leva o número. */
function upgradeName(id: string, name: string, tier: number): string {
  const names = id === 'rod' ? ROD_NAMES : id === 'reel' ? REEL_NAMES : null;
  return names?.[tier] ?? `${name} ${'I'.repeat(tier)}`;
}

/** O que passa a estar disponível ao chegar em um nível. */
export function unlocksAt(level: number): Unlock[] {
  return [
    ...AREAS.filter((a) => a.minLevel === level).map((a): Unlock => ({ kind: 'area', id: a.id, name: a.name })),
    ...ROADS.flatMap((r, i): Unlock[] => (i && r.minLevel === level ? [{ kind: 'roads', id: 'roads', tier: i + 1, name: `Estradas de ${r.name.toLowerCase()}` }] : [])),
    ...SEAS.filter((s) => s.cost && s.minLevel === level).map((s): Unlock => ({ kind: 'sea', id: s.id, name: s.name })),
    // Os peixes dos outros mares se descobrem lá.
    ...FISH.filter((f) => f.region === 'costa-rasa' && f.minLevel === level).map((f): Unlock => ({ kind: 'fish', id: f.id, name: f.name })),
    ...BUILDINGS.filter((b) => b.minLevel === level).map((b): Unlock => ({ kind: 'building', id: b.id, name: b.name })),
    ...BUILDINGS.flatMap((b) => RENOVATIONS[b.id].flatMap((t, i): Unlock[] => (t.minLevel === level ? [{ kind: 'renovation', id: b.id, name: `${b.name} nível ${i + 2}` }] : []))),
    ...CROPS.filter((c) => c.minLevel === level).map((c): Unlock => ({ kind: 'crop', id: c.id, name: c.name })),
    ...DISHES.filter((d) => d.minLevel === level).map((d): Unlock => ({ kind: 'dish', id: d.id, name: d.name })),
    ...GARDEN.extraPlots.filter((p) => p.minLevel === level).map((): Unlock => ({ kind: 'plot', id: 'plot', name: 'Mais um canteiro' })),
    ...KITCHEN.extraStoves.filter((s) => s.minLevel === level).map((): Unlock => ({ kind: 'stove', id: 'stove', name: 'Mais um fogão' })),
    ...UPGRADES.flatMap((u) =>
      u.tiers.flatMap((t, i): Unlock[] => (t.minLevel === level ? [{ kind: 'upgrade', id: u.id, tier: i + 1, name: upgradeName(u.id, u.name, i + 1) }] : [])),
    ),
    ...SHOP_DECORATIONS.filter((d) => d.minLevel === level).map((d): Unlock => ({ kind: 'decoration', id: d.id as DecorationId, name: d.name })),
  ];
}
