import type { BuildingId } from '../data/buildings';
import { C, SHADE, ball, dot, flat, ground, line, miniFish, oval, shape, sparkle, thumb, tone, tube, xy } from './thumbs/draw';
import { EXTRA_BUILDINGS } from './thumbs/buildingsExtra';
import { box, castShadow, chimney, door, front, house, pane, roof, smoke, view, type View } from './thumbs/house';

const post = (v: View, x: number, z: number, h: number): string => tube(`M${xy(v(x, 0, z))}L${xy(v(x, h, z))}`, C.wood, 2);

function market(): string {
  const v = view(8.5, 47.5);
  const [w, h, d] = [36, 21, 18];
  return (
    castShadow(v, w, d) +
    shape(front(v, 0, 0, w, h, d), tone(C.wood, -0.35)) +
    post(v, 1, d - 1, h) +
    post(v, w - 1, d - 1, h) +
    box(v, [2, 0, 2], [w - 4, 7.5, 7], C.woodLight) +
    line(`M${xy(v(3, 3.7))}L${xy(v(w - 3, 3.7))}`, tone(C.woodLight, -0.3), 1) +
    [C.fish, C.pink, C.fish].map((color, i) => miniFish(...v(8 + i * 10, 9.6, 4), 0.6, color, 14, 1.2)).join('') +
    post(v, 0, 0, h) +
    post(v, w, 0, h) +
    roof(v, w, d, h, 10, [C.blue, C.teal]) +
    // A placa do peixe amarelo fica em pé no beiral.
    miniFish(...v(17, 25), 1.3, C.yellow, 12, 1.6)
  );
}

function warehouse(): string {
  const v = view(8.5, 45.5);
  const w = 35;
  return (
    house(
      { view: v, w, h: 21, d: 18, rise: 10, wall: C.red, post: C.cream, roof: [tone(C.woodDark, 0.12), C.wood] },
      shape(front(v, 10, 0, 15, 15.5), C.woodLight) +
        line(`M${xy(v(10.5, 0.5))}L${xy(v(24.5, 15))}M${xy(v(24.5, 0.5))}L${xy(v(10.5, 15))}`, C.cream, 2.2) +
        line(front(v, 10, 0, 15, 15.5), C.cream, 1.2),
    ) +
    box(v, [-0.5, 0, -8], [8.5, 8, 6], C.woodLight) +
    line(`M${xy(v(0.5, 1, -8))}L${xy(v(7, 7, -8))}`, tone(C.woodLight, -0.3), 1.2) +
    box(v, [26, 0, -6], [7, 6.5, 5], C.wood)
  );
}

function fishmonger(): string {
  const v = view(9, 45);
  const w = 34;
  const awning = Array.from({ length: 5 }, (_, i) => {
    const x = 13.5 + i * 3.9;
    return shape(`M${xy(v(x, 17.5, 0))}L${xy(v(x + 3.9, 17.5, 0))}L${xy(v(x + 3.9, 13, -5))}q-1.8 2.4 -3.6 -1Z`, i % 2 ? C.white : C.red, 'stroke-width="1.2"');
  }).join('');
  const [sx, sy] = v(w, 17, 9);
  return (
    house(
      { view: v, w, h: 20.5, d: 18, rise: 9.5, wall: C.white, post: C.teal, roof: [C.teal, C.blue] },
      door(v, 3.5, 7.5, 14.5, C.blue) +
        pane(v, 14, 5, 18, 11, C.white) +
        box(v, [13, 3.5, -4], [20, 2.2, 4], C.woodLight, 'stroke-width="1.5"') +
        [0, 1, 2].map((i) => miniFish(...v(17 + i * 6.3, 7.5, -3), 0.42, C.pink, 14, 1)).join('') +
        awning,
    ) +
    // Placa redonda na parede da sombra.
    oval(sx, sy, 5.2, 6, C.cream, 'transform="rotate(-12 ' + `${sx.toFixed(1)} ${sy.toFixed(1)})"`) +
    miniFish(sx, sy, 0.42, C.blue, -26, 1.1)
  );
}

function smokehouse(): string {
  const v = view(8, 46);
  const w = 28;
  const rack = view(41, 56);
  return (
    house(
      { view: v, w, h: 20.5, d: 18, rise: 10, wall: C.stone, post: tone(C.stone, -0.15), roof: [C.iron, C.stoneDark], texture: 'stone' },
      door(v, 5, 9.5, 15, C.wood) + pane(v, 18, 7, 7, 7.5, C.woodDark),
      chimney(v, 17, 23, 15, C.stoneDark),
    ) +
    smoke(35, 9) +
    // Varal de peixes defumando.
    tube(`M${xy(rack(0, 0))}L${xy(rack(0, 16))}M${xy(rack(17, 0))}L${xy(rack(17, 16))}`, C.woodDark, 1.6, 2.4) +
    tube(`M${xy(rack(-1, 15))}L${xy(rack(18, 15))}`, C.woodLight, 1.6, 2.4) +
    [4.5, 12.5].map((x) => miniFish(...rack(x, 8), 0.58, '#d98a3d', 90, 1.4)).join('')
  );
}

function kitchen(): string {
  const v = view(6, 43.5);
  const w = 31;
  const roofTone = '#dda12f';
  const cloth = Array.from({ length: 6 }, (_, i) =>
    shape(`M${xy(v(2.5 + i * 4, 8.5, -7))}L${xy(v(6.5 + i * 4, 8.5, -7))}L${xy(v(6.5 + i * 4, 3, -7))}L${xy(v(4.5 + i * 4, 1.6, -7))}L${xy(v(2.5 + i * 4, 3, -7))}Z`, i % 2 ? C.white : C.red, 'stroke-width="1"'),
  ).join('');
  const [px, py] = v(13, 9, -4.5);
  const pan = (x: number, r: number): string => {
    const [cx, cy] = v(x, 13);
    return line(`M${xy([cx, cy - 5])}L${xy([cx, cy])}`, C.cream, 1.2) + ball(cx, cy, r, C.roof, 'stroke-width="1.2"');
  };
  return (
    house(
      { view: v, w, h: 21, d: 17, rise: 10, wall: C.cream, post: C.wood, roof: [roofTone, tone(roofTone, -0.22)] },
      shape(front(v, 3, 5, 25, 12.5), tone(C.woodDark, -0.3), 'stroke-width="1.5"') + pan(23, 2.8),
    ) +
    box(v, [1.5, 0, -7], [27, 8.5, 6], C.wood, 'stroke-width="1.5"') + cloth +
    // Panelão no balcão, por cima da beira do telhado.
    tube(`M${xy([px - 9.5, py - 5])}H${(px + 9.5).toFixed(1)}`, C.iron, 1.6, 2.2) +
    shape(`M${xy([px - 7.5, py - 9])}V${(py - 1).toFixed(1)}Q${xy([px, py + 4])} ${xy([px + 7.5, py - 1])}V${(py - 9).toFixed(1)}Z`, C.teal) + line(`M${xy([px - 4.5, py - 4])}v3`, tone(C.teal, 0.5), 1.8) + oval(px, py - 9, 7.5, 2.8, '#f0862b', 'stroke-width="1.4"') +
    // Forno de barro com a chaminé própria.
    tube('M54 41V20', '#c96f45', 4.4) + shape('M50.6 20.5h6.8v-3h-6.8Z', '#a9552f', 'stroke-width="1.4"') + smoke(52, 15) +
    shape('M38 57C36 43 43 37 50 37C58 37 63 44 61.5 55Q50 62 38 57Z', '#d98456') + flat('M61 54C63 45 58 38.5 52 37.5C58 44 57 53 54 58Q59 57 61 54Z', SHADE, 0.25) +
    shape('M42.5 57.5V52Q42.5 46.5 47.5 46.8Q52.5 47 52.5 52.5V58.5Q47 59 42.5 57.5Z', tone(C.woodDark, -0.5), 'stroke-width="1.4"') + flat('M44.5 57.5Q44 54 47 50.5Q51 54 50.5 58Q47 58.3 44.5 57.5Z', '#ffb03a')
  );
}

function cottage(): string {
  const v = view(7, 45.5);
  const w = 28;
  const yard = view(40, 57);
  return (
    house(
      { view: v, w, h: 19, d: 17, rise: 10, wall: C.cream, post: C.wood, roof: [C.pine, C.teal] },
      door(v, 4, 7.5, 14, C.woodDark) + pane(v, 15, 6, 10, 8.5, C.white) + flat(front(v, 14, 3.5, 12, 2.5, -0.5), C.red),
      chimney(v, 17, 22, 10, C.stone),
    ) +
    smoke(33, 14) +
    tube(`M${xy(yard(0, 0))}L${xy(yard(0, 14))}M${xy(yard(19, 0))}L${xy(yard(19, 14))}`, C.woodDark, 1.4, 2.4) +
    line(`M${xy(yard(0, 13.5))}Q${xy(yard(9.5, 11))} ${xy(yard(19, 13.5))}`, C.woodDark, 1.1) +
    shape('M41.7 45.8l7 1.7v8.6l-7 -1.7Z', C.blue, 'stroke-width="1.4"') +
    shape('M50.6 48.2l5.9 1.5v7.2l-5.9 -1.5Z', C.red, 'stroke-width="1.4"')
  );
}

function oysters(): string {
  const v = view(4.5, 41);
  const [w, d] = [40, 24];
  const stakes = (z: number): string => [1, w / 2, w - 1].map((x) => tube(`M${xy(v(x, 4, z))}L${xy(v(x, 16, z))}`, C.wood, 2)).join('');
  const rope = (z: number): string => line(`M${xy(v(1, 14, z))}Q${xy(v(10, 10, z))} ${xy(v(w / 2, 14, z))}Q${xy(v(30, 10, z))} ${xy(v(w - 1, 14, z))}`, C.woodDark, 1.5);
  const hanging = (z: number): string =>
    [6, 14, 26, 34].map((x, i) => {
      const [cx, cy] = v(x, 9, z);
      return oval(cx, cy, 2.6, 3.4, i % 2 ? C.stoneDark : C.plasterDark, 'stroke-width="1.3"');
    }).join('');
  return (
    box(v, [0, 0, 0], [w, 6, d], C.stone) +
    shape(`M${xy(v(2.5, 6, 2.5))}L${xy(v(w - 2.5, 6, 2.5))}L${xy(v(w - 2.5, 6, d - 2.5))}L${xy(v(2.5, 6, d - 2.5))}Z`, C.shallow, 'stroke-width="1.4"') +
    flat(`M${xy(v(4, 6, 14))}L${xy(v(16, 6, 14))}L${xy(v(12, 6, d - 4))}L${xy(v(4, 6, d - 4))}Z`, C.foam, 0.6) +
    stakes(d - 2) + rope(d - 2) + hanging(d - 2) +
    // A ostra aberta com a pérola é o que se reconhece de longe.
    shape('M17 39C13 29 20 20 31 21C42 22 47 30 43 39C36 43 24 43 17 39Z', tone(C.stoneDark, 0.1)) +
    shape('M20 38C17 30 22 24 31 24.5C39 25 43 31 40.5 38C34 41 26 41 20 38Z', '#f7dfe2', 'stroke-width="1.2"') +
    line('M25 27.5L27 34M31 26.5V33M37 28L35 34', '#dcb4bd', 1.2) +
    shape('M12 42C14 38 22 37 31 37.5C40 38 47 39 49 43C46 52 38 56 29 55C20 54.5 13 50 12 42Z', C.stoneDark) +
    shape('M15 42C18 39.5 24 39 31 39.3C39 39.7 44 40.5 46 43C42 47.5 36 48.5 29 48C22 47.5 17 45.5 15 42Z', '#f7dfe2', 'stroke-width="1.2"') +
    line('M20 51q9 4 20 1', tone(C.stoneDark, -0.4), 1.2) +
    ball(30.5, 40, 5.2, C.white, 'stroke-width="1.5"') +
    dot(32, 41.5, 3, '#e3d3e4', 2.6) + dot(28.8, 38.2, 1.5, '#ffffff')
  );
}

function inn(): string {
  const v = view(10, 48);
  const w = 32;
  const rail = Array.from({ length: 5 }, (_, i) => `M${xy(v(0.5 + i * 7.8, 14, -4))}L${xy(v(0.5 + i * 7.8, 18.5, -4))}`).join('');
  const [sx, sy] = v(w, 21, 8);
  return (
    house(
      { view: v, w, h: 31, d: 17, rise: 8.5, wall: C.yellow, post: C.white, roof: [C.roof, C.roofDark] },
      [4, 19].map((x) => pane(v, x, 17, 9, 10)).join('') +
        pane(v, 3, 3.5, 7, 7) + pane(v, 22, 3.5, 7, 7) + door(v, 12, 8, 12, C.teal) +
        box(v, [-1, 12.5, -4], [w + 2, 1.8, 4], C.wood, 'stroke-width="1.4"') +
        tube(rail, C.white, 1.3, 1.6) +
        tube(`M${xy(v(-0.5, 18.5, -4))}L${xy(v(w + 0.8, 18.5, -4))}`, C.white, 1.8, 1.8),
    ) +
    // Placa com a lua: aqui se dorme.
    ball(sx + 1, sy + 1, 5.6, C.blue) +
    flat(`M${(sx + 2.8).toFixed(1)} ${(sy - 2.2).toFixed(1)}a3.4 3.4 0 1 0 1 5a3 3 0 0 1 -1 -5Z`, C.cream)
  );
}

const DRAWINGS: Record<BuildingId, string> = {
  market: ground(C.path, 48) + market(),
  warehouse: ground(C.path) + warehouse(),
  fishmonger: ground(C.grass) + fishmonger(),
  smokehouse: ground(C.grass) + smokehouse(),
  kitchen: ground(C.grass) + kitchen(),
  cottage: ground(C.grass) + cottage(),
  oysters: ground(C.sand, 48) + oysters() + sparkle(51, 14, 5),
  inn: ground(C.grass) + inn(),
  ...EXTRA_BUILDINGS,
};

/** Miniatura de cada prédio, com as cores e os detalhes do modelo 3D. */
export const buildingIcon = (id: BuildingId): string => thumb(DRAWINGS[id]);

/** Terreno em obras: parede de tijolos pela metade, andaime e tábuas. */
function site(): string {
  const v = view(9.5, 46);
  const poles = (z: number): string => tube(`M${xy(v(0, 0, z))}L${xy(v(0, 29, z))}M${xy(v(33, 0, z))}L${xy(v(33, 29, z))}`, C.woodLight, 2.2);
  const beam = (z: number, y: number): string => tube(`M${xy(v(-2, y, z))}L${xy(v(35, y, z))}`, C.wood, 2.2);
  const steps = [30, 24, 17, 9];
  const joints = steps.map((w, r) => {
    const cuts = Array.from({ length: 5 }, (_, i) => 5 + (r % 2) * 3 + i * 6).filter((x) => x < w);
    return `M${xy(v(2, r * 5, 3))}L${xy(v(2 + w, r * 5, 3))}` + cuts.map((x) => `M${xy(v(2 + x, r * 5, 3))}L${xy(v(2 + x, r * 5 + 5, 3))}`).join('');
  });
  return (
    castShadow(v, 33, 18, 6) + poles(18) + beam(18, 25) +
    steps.map((w, r) => box(v, [2, r * 5, 3], [w, 5, 6], C.roof, 'stroke-width="1.4"')).join('') +
    line(joints.join(''), tone(C.roof, -0.4), 1.1) +
    poles(0) + beam(0, 25) +
    box(v, [-3, 0, -9], [17, 2.5, 4], C.woodLight) + box(v, [-1, 2.5, -8.5], [15, 2.5, 4], C.wood) +
    // Balde de cimento.
    shape('M47 50h9l-1.3 7.5h-6.4Z', C.iron) + oval(51.5, 50, 4.5, 1.7, '#d6d1c8', 'stroke-width="1.3"')
  );
}

export const SITE_ICON = thumb(ground(C.path) + site());
