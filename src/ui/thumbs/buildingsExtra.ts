import type { ExtraBuildingId } from '../../entities/buildingModelsExtra';
import { C, INK, SHADE, ball, contactShadow, dot, flat, ground, line, oval, placed, poly, shape, sparkle, tone, tube, xy, type Point } from './draw';
import { box, castShadow, door, front, house, roof, side, view, type View } from './house';

const post = (v: View, x: number, z: number, h: number, color: string): string => tube(`M${xy(v(x, 0, z))}L${xy(v(x, h, z))}`, color, 2.2);
const thin = 'stroke-width="1.3"';

/** Água triangular de palha, em camadas de franja desfiada. */
function thatch(a: Point, b: Point, top: Point, color: string, teeth: number): string {
  const at = (u: number, t: number): Point => {
    const [x, y] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    return [x + (top[0] - x) * t, y + (top[1] - y) * t];
  };
  const fringe = (t: number, count: number): Point[] =>
    Array.from({ length: count * 2 + 1 }, (_, i) => at(1 - i / (count * 2), t + (i % 2 ? 0.07 : -0.05)));
  const layers = [0, 0.32, 0.62].map((t, r) => shape(poly(at(0, Math.min(1, t + 0.42)), at(1, Math.min(1, t + 0.42)), ...fringe(t, teeth - r * 2)), tone(color, r * 0.16)));
  return (
    `<g stroke="${tone(color, -0.42)}" stroke-width="1">${layers.join('')}</g>` +
    line(poly(at(0, 1), ...fringe(0, teeth)), INK, 1.6)
  );
}

function kiosk(): string {
  const v = view(9.5, 45.5);
  const [w, h, d] = [32, 21.5, 20];
  const top = v(w / 2, h + 16, d / 2);
  const straw = '#eebf4e';
  const stripes = Array.from({ length: 7 }, (_, i) => shape(front(v, (i * w) / 7, 0, w / 7, 9), i % 2 ? C.teal : C.white, 'stroke-width="1"')).join('');
  const sideStripes = [0, 1, 2, 3].map((i) => shape(side(v, w, 0, i * 4, 4, 9), tone(i % 2 ? C.white : C.teal, -0.28), 'stroke-width="1"')).join('');
  const coconut = (x: number, y: number, r: number): string =>
    ball(x, y, r, C.leaf, 'stroke-width="1.4"') + dot(x - r * 0.3, y - r * 0.3, r * 0.45, tone(C.leafLight, 0.3));
  const [cx, cy] = v(9, 15.2, 0);
  return (
    castShadow(v, w, d) +
    post(v, 1, d - 1, h, C.woodLight) + post(v, w - 1, d - 1, h, C.woodLight) +
    shape(side(v, w, 0, 0, 16, 9), C.white) + sideStripes + line(side(v, w, 0, 0, 16, 9), INK, 1.6) +
    stripes + line(front(v, 0, 0, w, 9), INK, 1.6) +
    box(v, [-1, 9, -1.4], [w + 2.2, 2, 18], C.woodLight, 'stroke-width="1.4"') +
    coconut(...v(26, 13.4, 1), 3.4) + coconut(...v(19, 13.4, 1), 3.4) +
    post(v, 0, 0, h, C.woodLight) + post(v, w, 0, h, C.woodLight) +
    thatch(v(w + 4, h, -4), v(w + 4, h, d + 4), top, tone(straw, -0.24), 6) +
    thatch(v(-4, h, -4), v(w + 4, h, -4), top, straw, 9) +
    ball(top[0], top[1], 2.4, C.wood, 'stroke-width="1.4"') +
    // O coco da casa, com canudo e guarda-solzinho.
    tube(`M${xy([cx + 1.5, cy - 3])}L${xy([cx + 5, cy - 12])}`, C.white, 1.3, 2) +
    line(`M${xy([cx - 1, cy - 2])}L${xy([cx - 4.4, cy - 12])}`, INK, 1.8) +
    placed(
      shape('M-9.5 2.6Q-8 -7 0 -7Q8 -7 9.5 2.6Q6.4 .2 3.2 2.6Q0 .2 -3.2 2.6Q-6.4 .2 -9.5 2.6Z', C.red) + flat('M-.4 -6.4Q-3.4 -3 -3.2 2Q0 .2 3.2 2Q3 -3 .4 -6.4Z', tone(C.red, 0.42)) + dot(0, -7.2, 1.3, C.yellow),
      cx - 5, cy - 13.5, 0.92, -16, 1.5,
    ) +
    ball(cx, cy, 5.4, C.leaf) + dot(cx - 1.6, cy - 1.2, 2.5, tone(C.leafLight, 0.3)) + oval(cx + 0.4, cy - 3.8, 3, 1.3, C.white, 'stroke-width="1.2"')
  );
}

function shipyard(): string {
  const v = view(7, 43.5);
  const [w, h, d] = [34, 29, 17];
  // O casco fica logo atrás do beiral, com a proa saindo do galpão.
  const at = (x: number, y: number): string => xy(v(x, y, -2.5));
  const pale = '#f9dfae';
  const plank = '#edbd7c';
  const dark = C.woodDark;
  const body = `M${at(-1, 18.5)}Q${at(18, 11.5)} ${at(44, 24)}Q${at(42, 7)} ${at(31, 4.6)}L${at(5, 4.6)}Q${at(0, 9)} ${at(-1, 18.5)}Z`;
  const ribs = ([[5.6, 2.6, 17.6], [12, 10.6, 16], [18.5, 18.5, 15.6], [25, 27, 16.6], [31, 35.6, 19.6]] as const)
    .map(([low, high, y]) => `M${at(low, 6)}Q${at((low + high) / 2 + (high - low) * 0.35, 8)} ${at(high, y)}`).join('');
  const horse = (x: number): string => tube(`M${at(x - 3.6, -1)}L${at(x - 1.2, 4)}M${at(x + 3.6, -1)}L${at(x + 1.2, 4)}`, C.wood, 1.9, 2.4);
  return (
    castShadow(v, w, d) +
    shape(front(v, 0, 0, w, h, d), tone(dark, -0.3)) +
    line([7, 14, 21].map((y) => `M${xy(v(0, y, d))}L${xy(v(w, y, d))}`).join(''), tone(dark, -0.6), 1) +
    post(v, w, d - 1, h, dark) +
    shape(poly(v(w, h - 3, 0), v(w, h + 8, d / 2), v(w, h - 3, d)), tone(dark, -0.1)) +
    post(v, 0, 0, h, dark) + post(v, w, 0, h, dark) +
    contactShadow(27, 53, 19, 4) + horse(9) + horse(28) +
    // Cavername à mostra; só as primeiras tábuas já foram pregadas.
    shape(body, tone(dark, -0.5)) + line(ribs, pale, 3.1) +
    shape(`M${at(0.4, 11)}Q${at(18, 7)} ${at(42.4, 14)}Q${at(39.6, 7)} ${at(31, 4.6)}L${at(5, 4.6)}Q${at(1.6, 7)} ${at(0.4, 11)}Z`, plank, 'stroke-width="1.3"') +
    flat(`M${at(1.8, 7.8)}Q${at(18, 5.4)} ${at(40.6, 9.8)}Q${at(37.6, 6.4)} ${at(31, 5.2)}L${at(5.2, 5.2)}Q${at(2.8, 6)} ${at(1.8, 7.8)}Z`, tone(plank, -0.26)) +
    line(body, INK, 1.6) +
    tube(`M${at(-1, 18.5)}Q${at(18, 11.5)} ${at(44, 24)}`, pale, 1.8, 2.6) + tube(`M${at(44.2, 26)}Q${at(42.6, 12)} ${at(37, 6.6)}`, plank, 2.2, 2.6) +
    roof(v, w, d, h, 8, [C.blue, tone(C.blue, -0.3)])
  );
}

const hive = (x: number, y: number, color: string): string => {
  const v = view(x, y);
  return (
    contactShadow(x + 8, y + 2, 8, 2.4) +
    box(v, [0, 0, 0], [9, 11, 6.5], color, 'stroke-width="1.4"') +
    line(`M${xy(v(0, 5.8))}L${xy(v(9, 5.8))}L${xy(v(9, 5.8, 6.5))}`, tone(color, -0.42), 1.1) +
    line(`M${xy(v(2.4, 1.8))}L${xy(v(6.6, 1.8))}M${xy(v(3.4, 8.6))}L${xy(v(5.6, 8.6))}`, INK, 1.7) +
    box(v, [-1, 11, -1], [11, 2, 8.5], tone(C.wood, 0.12), 'stroke-width="1.4"')
  );
};

const bee = (x: number, y: number, s: number, rotate: number): string =>
  placed(
    oval(-1.4, -5, 2.6, 4, '#eefaff', 'transform="rotate(-24 -1.4 -5)"') + oval(3, -4.6, 2.4, 3.6, '#eefaff', 'transform="rotate(24 3 -4.6)"') +
      oval(0, 0, 6.2, 4.4, C.yellow) + line('M-.4 -4V4M3 -3.4V3.4', INK, 1.9) + dot(-3.6, -0.8, 1, INK),
    x, y, s, rotate, 1.3,
  );

function apiary(): string {
  const v = view(5.5, 41.5);
  const wall = '#e9a63a';
  const [hx, hy] = v(15.6, 10.6);
  return (
    house(
      { view: v, w: 25, h: 18, d: 16, rise: 10, wall, post: C.wood, roof: [C.red, C.roofDark] },
      door(v, 3.5, 7, 12.5, C.woodDark) +
        // Janelinha em forma de favo.
        shape(`M${xy([hx - 4, hy - 3.4])}l4 -1.4l4 3.6v4.4l-4 1.4l-4 -3.6Z`, '#ffe08a', 'stroke-width="1.4"'),
    ) +
    hive(47.6, 45, C.pink) + hive(24.4, 53, C.white) + hive(37.4, 52, '#8fcbea') +
    bee(51, 14, 1, 14) + bee(58, 27.4, 0.72, -12) +
    line('M43.6 10.4q-3.5 -1 -3 -4.5', INK, 1.1, 0.6)
  );
}

function observatory(): string {
  const brass = '#e2a83c';
  return (
    contactShadow(43, 55, 18, 4.6) +
    // Degrau de pedra e torre.
    shape('M13.5 49.5V54Q32 65 50.5 54V49.5Z', C.stone) + flat('M50 51V53.8Q44 57.4 37 58.6Q42 54 42 50Z', SHADE, 0.25) + oval(32, 49.5, 18.5, 6.4, tone(C.stone, 0.4)) +
    shape('M17.5 26V49.5Q32 58 46.5 49.5V26Z', C.white) +
    shape('M17.5 32.5Q32 41 46.5 32.5V38Q32 46.5 17.5 38Z', C.blue, 'stroke-width="1.3"') +
    flat('M46 28V49.2Q41 52.2 36 53.1Q40.5 47 40.5 28Z', SHADE, 0.24) +
    shape('M27 54.4V46.5Q27 42.4 31.5 42.6Q36 42.4 36 46.5V54.4Q31.5 55.4 27 54.4Z', C.blue, 'stroke-width="1.5"') + flat('M28.6 53.4V46.6Q28.6 44 31 43.9V53.8Z', tone(C.blue, 0.38)) + dot(34.4, 49.4, 0.9, C.yellow) +
    ball(22, 46, 2.3, C.glass, 'stroke-width="1.3"') +
    // Cúpula.
    shape('M14 25V28.5Q32 39 50 28.5V25Z', C.cream) + flat('M49.4 26V28.2Q45 30.7 40 32V28Z', SHADE, 0.25) +
    shape('M14 25.5C14 14.5 21 7.5 32 7.5C43 7.5 50 14.5 50 25.5Q32 36 14 25.5Z', C.blue) +
    flat('M49.2 25.3C49.2 15.5 43.5 9 35 8.2C42 13 44 21 42.5 29Q46.5 27.4 49.2 25.3Z', SHADE, 0.27) +
    line('M22.6 29.2C21.6 21 24 12.5 29.5 7.9', tone(C.blue, -0.35), 1.1) + line('M17.6 22.5Q18.8 15.5 24 12', tone(C.blue, 0.55), 2.6) +
    shape('M28 30.5C27 21 29 11.5 34.5 7.6Q38.5 7.9 42 9.7C37.8 14.5 36.6 22 37.4 30.3Q32.5 31.3 28 30.5Z', tone(C.blue, -0.72)) +
    // Luneta de latão saindo pela fenda.
    placed(
      shape('M-5 -3H9V3H-5Z', tone(brass, -0.12)) + shape('M8 -4.2H19V4.2H8Z', brass) + flat('M8.8 1.2H18.2V3.5H8.8ZM-4.2 1H7.2V2.4H-4.2Z', SHADE, 0.25) + flat('M9.4 -3.2H17.8V-1.6H9.4Z', '#fff0b8') +
        shape('M19 -5.4H22V5.4H19Z', tone(brass, 0.25)) + oval(22.4, 0, 1.5, 4.7, C.glass, thin),
      35, 20.5, 1, -40, 1.6,
    ) +
    sparkle(9, 13, 5.2, '#ffe08a') + sparkle(57, 25, 4, '#ffe08a')
  );
}

export const EXTRA_BUILDINGS: Record<ExtraBuildingId, string> = {
  kiosk: ground(C.sand) + kiosk(),
  shipyard: ground(C.sand) + shipyard(),
  apiary: ground(C.grass) + apiary(),
  observatory: ground(C.grass, 50) + observatory(),
};
