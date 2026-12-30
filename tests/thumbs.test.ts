import { describe, expect, it } from 'vitest';
import { AREAS } from '../src/config/areas';
import { BAITS, REEL_NAMES, ROD_NAMES } from '../src/data/baits';
import { BUILDINGS } from '../src/data/buildings';
import { CROPS } from '../src/data/crops';
import { DECORATIONS } from '../src/data/decorations';
import { DISHES, FISH_GROUPS, type FishGroup } from '../src/data/dishes';
import { FISH } from '../src/data/fish';
import { buildingIcon } from '../src/ui/buildingIcon';
import { fishIcon } from '../src/ui/fishIcon';
import { ICONS as LINE_ICONS } from '../src/ui/icons';
import { WILD_ICON, areaIcon } from '../src/ui/thumbs/areas';
import { roadsIcon } from '../src/ui/thumbs/roads';
import { baitIcon } from '../src/ui/thumbs/baits';
import { EXTRA_BUILDINGS } from '../src/ui/thumbs/buildingsExtra';
import { LOCKED_PLOT, cropIcon, plotIcon } from '../src/ui/thumbs/crops';
import { decorationIcon } from '../src/ui/thumbs/decorations';
import { COOKING_ICON, HONEY_ICON, STOVE_ICON, dishIcon, fishGroupIcon } from '../src/ui/thumbs/dishes';
import { reelIcon, rodIcon } from '../src/ui/thumbs/gear';
import { SCENES } from '../src/ui/thumbs/scenes';
import { seaIcon } from '../src/ui/thumbs/seas';

const GROUPS = Object.keys(FISH_GROUPS) as FishGroup[];
const PLOTS = [plotIcon(null, 0), LOCKED_PLOT, plotIcon('tomate', 0), ...CROPS.flatMap((c) => [plotIcon(c.id, 0.5), plotIcon(c.id, 1)])];
const KITCHEN = [...CROPS.map((c) => cropIcon(c.id)), ...DISHES.map((d) => dishIcon(d.id)), ...GROUPS.map(fishGroupIcon), STOVE_ICON, COOKING_ICON, HONEY_ICON];
const DECOR = DECORATIONS.map((d) => decorationIcon(d.id));
const LANDS = [...[1, 2, 3, 4].map(roadsIcon), ...AREAS.map((a) => areaIcon(a.id)), WILD_ICON];
const SEAS = [...new Set(FISH.map((f) => f.region))].map(seaIcon);
const EXTRAS = (Object.keys(EXTRA_BUILDINGS) as (keyof typeof EXTRA_BUILDINGS)[]).map(buildingIcon);

const ICONS = [
  ...PLOTS,
  ...KITCHEN,
  LINE_ICONS.options,
  LINE_ICONS.rotate,
  LINE_ICONS.move,
  LINE_ICONS.check,
  ...BUILDINGS.map((b) => buildingIcon(b.id)),
  ...DECOR,
  ...LANDS,
  ...SEAS,
  ...BAITS.map((b) => baitIcon(b.id)),
  ...ROD_NAMES.map(rodIcon),
  ...REEL_NAMES.map(reelIcon),
  ...Object.values(SCENES),
  ...FISH.flatMap((f) => [fishIcon(f.id), fishIcon(f.id, true)]),
];

describe('miniaturas', () => {
  it('cada espécie tem desenho próprio, sem cair no padrão', () => {
    expect(new Set(FISH.map((f) => fishIcon(f.id))).size).toBe(FISH.length);
  });

  it('os peixes são leves, e a silhueta escondida dos de forma especial é só deles', () => {
    for (const { id } of FISH) expect(fishIcon(id).length).toBeLessThanOrEqual(5000);
    const odd = ['regaleco', 'peixe-lua', 'arraia', 'agulhao', 'tamboril', 'voador', 'galo', 'cirurgiao', 'frade', 'dourado', 'rei-da-mare'];
    const hidden = ['sardinha', ...odd].map((id) => fishIcon(id, true));
    expect(new Set(hidden).size).toBe(hidden.length);
  });

  it('cada mar tem cartão-postal próprio e leve', () => {
    expect(SEAS).toHaveLength(5);
    expect(new Set(SEAS).size).toBe(SEAS.length);
    for (const svg of SEAS) expect(svg.length).toBeLessThanOrEqual(9000);
  });

  it('cada produto, prato e fase do canteiro tem desenho próprio', () => {
    const all = [...PLOTS, ...KITCHEN];
    expect(new Set(all).size).toBe(all.length);
  });

  it('cada enfeite tem desenho próprio e leve', () => {
    expect(new Set(DECOR).size).toBe(DECORATIONS.length);
    for (const svg of DECOR) {
      expect(svg).toContain('viewBox="0 0 64 64"');
      expect(svg.length).toBeLessThanOrEqual(9000);
    }
  });

  it('áreas, construções novas e pratos têm desenho próprio e leve', () => {
    const all = [...LANDS, ...EXTRAS, ...KITCHEN];
    expect(new Set(all).size).toBe(all.length);
    for (const svg of all) expect(svg.length).toBeLessThanOrEqual(9000);
  });

  it('o canteiro muda de fase com o tempo', () => {
    for (const { id } of CROPS) {
      expect(plotIcon(id, 0.32)).toBe(plotIcon(id, 0));
      expect(plotIcon(id, 0.99)).toBe(plotIcon(id, 0.33));
      expect(plotIcon(id, 1.7)).toBe(plotIcon(id, 1));
    }
  });

  it('doze canteiros juntos continuam leves', () => {
    for (const svg of PLOTS) expect(svg.length).toBeLessThan(9000);
  });

  it('não têm coordenada quebrada, texto nem id que se repita na página', () => {
    for (const svg of ICONS) {
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).not.toMatch(/NaN|undefined|<text|<title|\bid=/);
    }
  });
});
