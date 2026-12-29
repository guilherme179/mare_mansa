import type { DecorationId } from '../../data/decorations';
import { C, INK, SHADE, ball, contactShadow, dot, flat, ground, group, line, oval, placed, poly, shape, sparkle, tone, tube, xy, type Point } from './draw';
import { box, castShadow, front, side, view, type View } from './house';

/** Pontos em volta de uma elipse, na ordem do relógio. */
const ring = (x: number, y: number, rx: number, ry: number, count: number, turn = 0): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count + turn) * Math.PI * 2;
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] as const;
  });

/** Contorno em gomos: folhagem, copas e pétalas. */
const lobes = (points: readonly Point[], bulge = 0.6): string =>
  `M${xy(points[0]!)}` +
  points.map((p, i) => {
    const q = points[(i + 1) % points.length]!;
    const r = (Math.hypot(q[0] - p[0], q[1] - p[1]) * bulge).toFixed(1);
    return `A${r} ${r} 0 0 1 ${xy(q)}`;
  }).join('') + 'Z';

export const flower = (x: number, y: number, r: number, color: string, stroke = 1.4): string =>
  shape(
    [0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const b = a + (Math.PI * 2) / 5;
      const [p, q] = [a, b].map((t) => [x + Math.cos(t) * r * 0.7, y + Math.sin(t) * r * 0.7] as const);
      return `${i ? '' : `M${xy(p!)}`}A${(r * 0.52).toFixed(1)} ${(r * 0.52).toFixed(1)} 0 1 1 ${xy(q!)}`;
    }).join('') + 'Z',
    color,
    `stroke-width="${stroke}"`,
  ) + dot(x, y, r * 0.38, color === C.yellow ? '#c9772b' : '#ffd97a');

type Bloom = readonly [x: number, y: number, r: number, color: string];
export const blooms = (list: readonly Bloom[], stroke = 1.2): string => list.map(([x, y, r, color]) => flower(x, y, r, color, stroke)).join('');

/** Moita redonda: sombra embaixo à direita, luz no alto à esquerda. */
export const bush = (x: number, y: number, rx: number, ry: number, count: number, color: string, turn = 0): string =>
  shape(lobes(ring(x, y, rx, ry, count, turn)), tone(color, -0.24)) +
  flat(lobes(ring(x - rx * 0.13, y - ry * 0.14, rx * 0.84, ry * 0.82, count, turn)), color) +
  flat(lobes(ring(x - rx * 0.36, y - ry * 0.4, rx * 0.4, ry * 0.36, 6)), tone(color, 0.3));

export const tuft = (x: number, y: number, color: string = C.grassDark): string => line(`M${x - 2.5} ${y - 3}L${x - 0.8} ${y}V${y - 4.5}M${x - 0.8} ${y}L${x + 2} ${y - 3}`, tone(color, -0.2), 1.3);

function stones(): string {
  const slab = (x: number, y: number, s: number, color: string, flip = 1): string => {
    const top = 'M-13 0C-13 -5 -6 -7 2 -6.6C10 -6 13.6 -3 13 1C12 5 5 6.8 -3 6.4C-10 6 -13 3 -13 0Z';
    return (
      dot(x + 2.5, y + 4, 13 * s, SHADE, 6.4 * s, 0.22) +
      placed(shape('M-13 0V2C-13 5 -10 8 -3 8.4C5 8.8 12 7 13 3V1Z', tone(color, -0.32)) + shape(top, color) + flat('M-10.5 -.6C-10 -4 -4 -5.2 2 -4.8C6 -4.4 5 -2.6 0 -2.2C-5 -2 -8 1.4 -10.5 -.6Z', tone(color, 0.5)), x, y, s, 0) +
      line(`M${x + 3 * flip} ${y - 1}l${3.5 * flip} 2.4l${-1 * flip} 2`, tone(color, -0.35), 1)
    );
  };
  return (
    ground(C.grass, 50, 29, 10) +
    // Pedras equilibradas, da maior para a menor.
    slab(31, 45, 1.5, C.stoneDark) + slab(33, 29.5, 1.12, tone(C.stone, 0.12), -1) + slab(31, 16, 0.76, tone(C.stone, 0.35)) +
    slab(52, 52.5, 0.44, tone(C.stone, 0.2)) + tuft(9, 52) + tuft(41, 58) +
    blooms([[13, 55, 3.8, C.white], [47, 57, 3.6, C.yellow]], 1.1)
  );
}

/** Ripa da cerca, com a ponta arredondada. */
const picket = (v: View, x: number, w: number, h: number): string => {
  const tip = (z: number): string => `M${xy(v(x, 0, z))}L${xy(v(x, h - 3, z))}C${xy(v(x, h + 1.6, z))} ${xy(v(x + w, h + 1.6, z))} ${xy(v(x + w, h - 3, z))}L${xy(v(x + w, 0, z))}Z`;
  return shape(side(v, x + w, 0, 0, 1.6, h - 3.2), tone(C.white, -0.36)) + shape(tip(0), C.white) + flat(front(v, x + w * 0.62, 0.8, w * 0.28, h - 4.5), SHADE, 0.13);
};

function fence(): string {
  const v = view(7, 42);
  const rail = (y: number): string => box(v, [-2, y, 1.6], [57, 4.6, 1.4], tone(C.white, -0.06), 'stroke-width="1.4"');
  return (
    ground(C.grass, 47, 30, 12) + castShadow(v, 51, 5, 3) +
    rail(17.5) + rail(6.5) +
    [1, 14.4, 27.8, 41.2].map((x) => picket(v, x, 8.2, 29)).join('') +
    tuft(18, 53) + tuft(33, 57) +
    blooms([[10, 48, 4.6, C.red], [24.5, 52.5, 4.4, C.yellow]])
  );
}

const flowerpot = (): string =>
  ground(C.grass, 51, 25, 8.5) + contactShadow(39, 54, 16, 4.5) +
  [[18, 28], [46, 28], [25, 33], [39, 33]].map(([x, y]) => ball(x!, y!, 6.5, x! < 30 ? C.leafLight : C.leaf, 'stroke-width="1.4"')).join('') +
  shape('M20 40L23.5 55Q32 59 40.5 55L44 40Z', '#c96f45') + flat('M43 41L39.7 54.7Q37 56 34 56.4Q37 48 37 41Z', SHADE, 0.25) + line('M24.5 44.5L26 52', tone('#c96f45', 0.4), 2) +
  shape('M16.5 35.5Q32 40 47.5 35.5V41.5Q32 46.5 16.5 41.5Z', tone('#c96f45', 0.14)) + flat('M46.8 36.5V41Q42 42.8 38 43.4V38.4Q43 37.6 46.8 36.5Z', SHADE, 0.22) +
  flower(32, 12.5, 9, C.white) + flower(17, 20.5, 9, C.red) + flower(47.5, 20, 9, C.pink) + flower(32, 28.5, 9.5, C.yellow);

const topiary = (): string =>
  ground(C.grass, 53, 25, 8) + contactShadow(41, 55, 15, 4) +
  shape('M22 46H42L40 57Q32 60 24 57Z', '#c96f45') + flat('M41 47L39.2 56.4Q36.5 57.6 34 58Q36.5 52 36.5 47Z', SHADE, 0.25) +
  bush(32, 34, 16, 13.5, 13, C.leaf) + bush(32, 13, 10.5, 9, 10, C.leafLight) +
  line('M37 31l1.6 1.6M29 39l1.6 -1.6M41 37l1.6 -1.4M34.5 43l1.6 1M23.5 36l1.4 1.4M35.5 12l1.4 1.2M31 17.5l1.6 -1.4', tone(C.leaf, -0.42), 1.2);

function lamp(): string {
  const iron = C.iron;
  const warm = '#ffcf5e';
  return (
    ground(C.grass, 53, 24, 7.5) + dot(30, 53, 17, '#ffe08a', 5, 0.75) + contactShadow(40, 54.5, 10, 2.2) +
    dot(32, 18.5, 20, warm, 18.5, 0.24) + dot(32, 18.5, 14.5, '#ffe39a', 14.5, 0.6) +
    tube('M32 51V28', iron, 3.4) + line('M31.2 48V29', tone(iron, 0.35), 1.1) +
    // Voltinhas de ferro embaixo da lanterna.
    line('M32 38C24 38 21 33 25 31.5M32 38C40 38 43 33 39 31.5', INK, 3.6) + line('M32 38C24 38 21 33 25 31.5M32 38C40 38 43 33 39 31.5', iron, 1.3) +
    shape('M24.5 56L26.5 51.5H37.5L39.5 56Q32 58.5 24.5 56Z', iron) + shape('M28 51.5L29.5 46.5H34.5L36 51.5Z', tone(iron, 0.12)) +
    shape('M25.5 29H38.5L36.5 32H27.5Z', iron) +
    shape('M22 11.5H42L38.5 29H25.5Z', warm) + flat('M41 12.3L38 28.2H34L35.5 12.3Z', '#e8933a', 0.55) + flat('M27.5 15C29 11.5 34 13 34.3 19C34.5 25 29.5 26.5 28.5 22Z', '#fffbe0') +
    line('M32 11.5V29', INK, 1.3) +
    shape('M19 11.5Q28 9 29 4.5H35Q36 9 45 11.5Q32 14 19 11.5Z', iron) + flat('M23 10.8Q29 9 30 5.6H32Q31 9.5 27 11.4Z', tone(iron, 0.4)) +
    ball(32, 3.2, 2.2, C.yellow, 'stroke-width="1.3"')
  );
}

function buoys(): string {
  const buoy = (x: number, y: number, s: number, rotate: number, color: string): string =>
    placed(
      tube('M-2 -13V-15.4A2 2 0 0 1 2 -15.4V-13', C.rope, 1.4, 2.4) +
        shape('M0 -13.5C6 -13.5 6 -11 9 -8C14.5 -1.5 12.5 11.5 0 11.5C-12.5 11.5 -14.5 -1.5 -9 -8C-6 -11 -6 -13.5 0 -13.5Z', color) +
        shape('M-11.8 -3Q0 1.5 11.8 -3Q12.8 1 11.6 4.6Q0 9 -11.6 4.6Q-12.8 1 -11.8 -3Z', C.white, 'stroke-width="1.2"') +
        flat('M6 -11C12 -3 10 8 -3 11.2C8 12 13 6 12.2 0C11.5 -5 8.5 -7.5 6 -11Z', SHADE, 0.24) + line('M-6.8 -6.5Q-4.5 -10 -1.5 -10.6', tone(color, 0.55), 2.4),
      x, y, s, rotate,
    );
  // Boia salva-vidas: o furo deixa ver o que está atrás.
  const circle = (r: number): string => `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`;
  const band = [0, 90, 180, 270].map((a) => `<path d="M-3.4 -12.4Q0 -13.4 3.4 -12.4L1.7 -5.3Q0 -5.8 -1.7 -5.3Z" fill="${C.red}" stroke-width="1.2" transform="rotate(${a + 45})"/>`).join('');
  const lifebuoy = placed(
    shape(circle(13) + circle(5.4), C.white, 'fill-rule="evenodd"') + band +
      flat('M9.2 -9.2A13 13 0 0 1 -9.2 9.2L-6 7.6A9.8 9.8 0 0 0 7.6 -6Z', SHADE, 0.24) + line('M-10.2 -2.6A10.5 10.5 0 0 1 -8.4 -6.2', '#ffffff', 1.8),
    32, 22, 1.3, 0,
  );
  const rope = 'M5 53C8 48.5 20 48.5 22 53C24 58 12 60 9 55.5C7 51 26 50 36 55C44 59 52 58.5 57 54';
  return (
    ground(C.sand, 48, 30, 11.5) + contactShadow(39, 51, 23, 6.5) +
    tube('M32 52V7', C.wood, 4.5) + lifebuoy + buoy(13.5, 43.5, 0.8, -10, C.yellow) + buoy(50.5, 43.5, 0.8, 8, C.teal) +
    line(rope, INK, 4.6) + line(rope, C.rope, 2.4) + `<g stroke-dasharray="1 3">${line(rope, C.wood, 2)}</g>`
  );
}

function picnic(): string {
  const v = view(11, 41);
  const [w, d] = [34, 20];
  const cell = (c: number, r: number): string => {
    const [cw, cd] = [w / 6, d / 4];
    return poly(v(c * cw, 19, r * cd), v((c + 1) * cw, 19, r * cd), v((c + 1) * cw, 19, (r + 1) * cd), v(c * cw, 19, (r + 1) * cd));
  };
  const cells = [0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3, 4, 5].filter((c) => (c + r) % 2 === 0).map((c) => cell(c, r))).join('');
  const drop = [0, 2, 4].map((c) => front(v, (c * w) / 6, 12, w / 6, 7)).join('');
  const edge = [1, 3].map((r) => side(v, w, 12, (r * d) / 4, d / 4, 7)).join('');
  const cloth = tone(C.white, -0.02);
  return (
    ground(C.grass, 47, 30, 12.5) + castShadow(v, w, d, 9) +
    box(v, [1, 7, d + 6], [w - 4, 2.2, 6], C.woodLight) +
    [3, w - 6].map((x) => box(v, [x, 0, 3], [3, 15, 14], C.wood, 'stroke-width="1.3"')).join('') +
    shape(side(v, w, 12, 0, d, 7), tone(cloth, -0.26)) + flat(edge, tone(C.red, -0.32)) + line(side(v, w, 12, 0, d, 7), INK, 1.6) +
    shape(front(v, 0, 12, w, 7), cloth) + flat(drop, C.red) + line(front(v, 0, 12, w, 7), INK, 1.6) +
    shape(poly(v(0, 19), v(w, 19), v(w, 19, d), v(0, 19, d)), cloth) + flat(cells, tone(C.red, 0.12)) + line(poly(v(0, 19), v(w, 19), v(w, 19, d), v(0, 19, d)), INK, 1.6) +
    [2, w - 5].map((x) => box(v, [x, 0, -9], [3, 6, 3], C.wood, 'stroke-width="1.3"')).join('') +
    box(v, [-1, 6, -11], [w + 2, 2.4, 7], C.woodLight) +
    // Cesta e melancia em cima da toalha.
    line('M23 15C22 4 38 4 37.5 16', INK, 3.8) + line('M23 15C22 4 38 4 37.5 16', C.woodLight, 1.5) +
    shape('M20.5 14.5Q30 18.5 40 14.5L38 23.5Q30 27.5 22.5 23.5Z', C.woodLight) + line('M22 19Q30 22.5 38.8 19M27 16.5L27.8 25M33.5 16.5L33 25', tone(C.woodLight, -0.4), 1.1) +
    shape('M39.5 27.5L47 17.5L53.5 28.5Q46 32.5 39.5 27.5Z', '#e9574d', 'stroke-width="1.4"') + line('M41 28Q46.5 31 52.2 28.2', C.leaf, 2) + dot(46, 23.5, 0.8, INK) + dot(48.5, 26, 0.8, INK) + dot(44.3, 26.5, 0.8, INK)
  );
}

function cherry(): string {
  const petal = (x: number, y: number, color: string = C.pink, r = 1.5): string => dot(x, y, r, color, r * 0.65);
  const pink = '#f6a3b8';
  const speck = (points: readonly Point[], color: string, r: number): string => points.map(([x, y]) => dot(x, y, r, color)).join('');
  return (
    ground(C.grass, 52, 28, 8.5) + dot(36, 53, 20, '#f7b7c8', 5.5, 0.55) + contactShadow(38, 53, 13, 3) +
    shape('M25 54Q28 50 27.5 43Q26 37 18 32L21 29Q27 32 30 36L31 26H35.5L35.5 37Q39 34 43 28L46 31Q42 39 37 43Q36.5 50 40 54Q32 56.5 25 54Z', C.woodDark) + flat('M29 53Q31 47 30.5 41L32.5 40Q33 48 32 53.5Z', C.wood) +
    bush(48, 27, 12.5, 10, 9, pink, 0.04) + bush(16, 26, 13, 10.5, 9, pink) + bush(33, 16.5, 18, 13, 12, pink) +
    speck([[25, 9], [33, 6.5], [20, 15], [13, 22], [30, 14], [7.5, 27]], '#fff1f3', 1.7) +
    speck([[42, 13], [38, 21], [27, 22.5], [46, 25], [52, 31], [19, 31], [44, 32]], '#e27d9e', 1.4) +
    [[13, 52], [21, 57], [31, 58.5], [43, 57], [50, 52], [47, 49], [18, 48.5]].map(([x, y], i) => petal(x!, y!, i % 2 ? '#fff1f3' : C.pink, 1.9)).join('') +
    petal(11, 41.5, C.pink, 1.7) + petal(52, 43, C.pink, 1.7)
  );
}

function arch(): string {
  const bow = (dx: number, dy: number): string => `M${11 + dx} ${54 + dy}V${29 + dy}A19 20 0 0 1 ${49 + dx} ${29 + dy}V${54 + dy}`;
  const leaves: readonly Point[] = [[8, 42.5], [14, 38], [6.5, 32], [15.5, 27], [10.5, 20.5], [22.5, 17.5], [19.5, 10.5], [30, 6.5], [32, 14], [40, 7.5], [41, 17], [50.5, 15], [47, 25], [56, 25.5], [48.5, 35], [57, 37], [53, 45]];
  return (
    ground(C.grass, 51, 30, 9.3) + shape('M19 59.6C22 55 24 52 29 47Q36 45.5 44 47C41 52 41 56 41.5 60.6Q30 62.5 19 59.6Z', C.path, `stroke="${tone(C.path, -0.3)}" stroke-width="1.2"`) +
    contactShadow(16, 54.5, 7, 2) + contactShadow(54, 54.5, 6, 2) +
    tube(bow(5, -4.5), tone(C.wood, -0.3), 2.8) +
    line('M11 47.5L16 43M49 47.5L54 43', INK, 4) + line('M11 47.5L16 43M49 47.5L54 43', C.wood, 1.5) +
    tube(bow(0, 0), C.woodLight, 3.6) +
    leaves.map(([x, y], i) => ball(x, y, 4, i > 10 ? tone(C.leaf, -0.14) : i % 2 ? C.leaf : C.leafLight, 'stroke-width="1.3"')).join('') +
    blooms([[10.5, 37.5, 4.8, C.yellow], [10.5, 26.5, 5.2, C.pink], [16, 15.5, 5.2, C.white], [25.5, 10.5, 5.2, C.red], [36, 10.2, 5.2, C.pink], [45.5, 15, 5.2, C.yellow], [51.5, 23, 5, C.white], [52.5, 32, 5, C.red], [52.5, 41, 4.4, C.pink]], 1.3)
  );
}

function boatbed(): string {
  const hull = tone(C.blue, 0.08);
  const rim = 'M2.5 17Q12 36 47 38.5L60.5 28Q30 26 2.5 17Z';
  return (
    ground(C.grass, 49, 30.5, 11.5) + contactShadow(40, 54, 22, 5.5) +
    shape(rim, C.woodDark) + line('M2.5 17Q30 26 60.5 28', INK, 4.2) + line('M2.5 17Q30 26 60.5 28', C.woodLight, 1.6) +
    [[13, 23], [20, 21], [28, 21], [37, 22], [46, 24], [53, 28], [17, 27], [26, 30], [36, 32], [46, 33]].map(([x, y], i) => ball(x!, y!, 5.4, i % 2 ? C.leaf : C.leafLight, 'stroke-width="1.3"')).join('') +
    blooms([[22, 14.5, 5.8, C.white], [33, 12, 6.2, C.red], [44, 15.5, 6, C.yellow], [15, 22, 5.2, C.yellow], [26.5, 23.5, 6.2, C.pink], [38.5, 23.5, 6.4, C.white], [50.5, 24, 6, C.red]], 1.4) +
    // Popa e costado, com a tinta gasta e um remendo.
    shape('M47 38.5L60.5 28L56.5 47.5L45 57Z', tone(hull, -0.3)) + flat('M46.4 47L58.4 37.2L57 44L45.8 53Z', tone(C.cream, -0.3)) + line('M47 38.5L60.5 28L56.5 47.5L45 57Z', INK, 1.6) +
    shape('M2.5 17Q12 36 47 38.5L45 57Q22 57 11.5 49.5Q5 36 2.5 17Z', hull) +
    shape('M5.8 32Q18 45 46.2 47L45.6 52.6Q20 52 9.4 44.4Q7.4 39 5.8 32Z', C.cream, 'stroke-width="1.2"') +
    line('M10.8 32.6l4 2.4M31 40.4l6 .8', tone(hull, 0.5), 1.6) +
    shape('M22 42.5L32.5 44.6L31.5 51.4L21 49.4Z', C.woodLight, 'stroke-width="1.3"') + dot(24, 45.3, 0.8, INK) + dot(29.6, 48.8, 0.8, INK) +
    line('M2.5 17Q12 36 47 38.5L60.5 28', INK, 5) + line('M2.5 17Q12 36 47 38.5L60.5 28', C.woodLight, 2.3) +
    ball(2.9, 16.5, 2, C.wood, 'stroke-width="1.3"')
  );
}

function fountain(): string {
  const pale = tone(C.stone, 0.3);
  const water = '#8fe3e6';
  const fall = (d: string): string => line(d, '#3f9fb4', 3.8) + line(d, '#d9fbfa', 2.2);
  const dish = (y: number, rx: number, h: number): string =>
    shape(`M${32 - rx} ${y}C${32 - rx + 2} ${y + h} ${32 - 4} ${y + h} ${32 - 3} ${y + h + 1.5}H35C36 ${y + h} ${32 + rx - 2} ${y + h} ${32 + rx} ${y}Z`, pale) +
    flat(`M${32 + rx - 0.8} ${y + 1}C${32 + rx - 3} ${y + h - 0.6} 37 ${y + h - 0.6} 34.4 ${y + h + 0.6}Q40 ${y + h * 0.5} ${32 + rx * 0.5} ${y + 2}Z`, SHADE, 0.27) +
    oval(32, y, rx, rx * 0.28, tone(pale, 0.4)) + oval(32, y + 0.3, rx - 2.4, rx * 0.28 - 1.4, water, 'stroke-width="1.1"');
  return (
    ground(C.grass, 49, 31, 11.3) + contactShadow(41, 54, 22, 6) +
    // Tanque de pedra.
    shape('M4 43V51C4 61.5 60 61.5 60 51V43Z', C.stone) + flat('M59.3 45V51C59 56 50 58 42 58.6Q48 55 48 49.5Z', SHADE, 0.27) +
    line('M13 49.5V56M24 51.8V58.3M36 52V58.6M48 50V56.8', tone(C.stone, -0.35), 1.2) +
    oval(32, 43, 28, 9, tone(pale, 0.35)) + oval(32, 43.5, 24, 6.8, '#4fbfd0', 'stroke-width="1.3"') + dot(26, 42.5, 16, water, 3.8) +
    shape('M28 45L29.5 31H34.5L36 45Q32 47 28 45Z', pale) + flat('M35.4 44.8L34 32H32.5L33 45.6Z', SHADE, 0.3) +
    dish(28.5, 18, 6) +
    fall('M16 29.5C12.5 32 12 38 12 43M48 29.5C51.5 32 52 38 52 43M23 32.5C21.5 36 21 40 21 46M41 32.5C42.5 36 43 40 43 46') +
    line('M8.5 44.5q3.5 -2.6 7 0M17.5 47.6q3.5 -2.6 7 0M39.5 47.6q3.5 -2.6 7 0M48.5 44.5q3.5 -2.6 7 0', C.foam, 1.8) +
    shape('M29.6 28.5L30.5 18H33.5L34.4 28.5Q32 29.8 29.6 28.5Z', pale, 'stroke-width="1.4"') +
    dish(16.5, 9.5, 4) +
    fall('M23 17.5C21 20 20.8 24 20.8 28M41 17.5C43 20 43.2 24 43.2 28') +
    // Jato no alto.
    line('M32 16V6M32 7C27.5 3.5 25.5 8 25.8 13M32 7C36.5 3.5 38.5 8 38.2 13', '#3f9fb4', 4) + line('M32 16V6M32 7C27.5 3.5 25.5 8 25.8 13M32 7C36.5 3.5 38.5 8 38.2 13', '#e6fffd', 2.2) +
    sparkle(9, 18, 5.5) + sparkle(54.5, 12, 6)
  );
}

function windmill(): string {
  const door = C.teal;
  const blade = (rotate: number, shade: number): string =>
    group(
      tube('M0 0V-23.5', C.wood, 1.5, 2.2) +
        shape('M.8 -6.5H7.8L8.6 -22.5H.8Z', tone(C.cream, shade), 'stroke-width="1.4"') + flat('M1.6 -17.6H7.6L7.9 -21.8H1.6Z', tone(C.red, shade)) + line('M.8 -12H8M.8 -17.4H8.2', C.wood, 1),
      `transform="translate(30.5 25) rotate(${rotate})"`,
    );
  return (
    ground(C.grass, 51, 29, 9.3) + contactShadow(45, 54, 15, 4.5) +
    shape('M19 53L24.5 22H40.5L47 53Q33 59 19 53Z', C.white) + flat('M46.2 52.7L40 22.6H34.5Q38 40 37.5 56Q43 55 46.2 52.7Z', SHADE, 0.25) +
    line('M21.5 39.5q2.5 .8 5 .8M23 47.5q2.5 1 5 1M39.5 33l3 -.6M41 45l4 -.8', tone(C.white, -0.28), 1.2) +
    shape('M27.5 56V47.5Q27.5 43 32 43Q36.5 43 36.5 47.5V56Q32 56.8 27.5 56Z', door) + flat('M29.2 54.8V48Q29.2 45 32 44.8V55Z', tone(door, 0.35)) + dot(34.8, 50.5, 0.9, C.yellow) +
    ball(32, 37, 3, C.glass, 'stroke-width="1.4"') +
    shape('M20.5 23Q26 17 31.5 5.5Q38.5 17 45 23Q33 28 20.5 23Z', C.roof) + flat('M43.6 22.6Q38 16.5 32 6.8Q35 17 34 24.8Q40 24.4 43.6 22.6Z', SHADE, 0.27) + line('M24.5 22Q28.5 17.5 30.5 12.5', tone(C.roof, 0.45), 1.8) +
    [115, 205, 295, 25].map((a, i) => blade(a, [-0.14, -0.08, 0, 0][i]!)).join('') +
    ball(30.5, 25, 3.2, C.yellow) + dot(29.6, 24, 1.1, '#fff1bd') +
    blooms([[13, 53, 4, C.pink], [51, 55.5, 4, C.yellow]])
  );
}

/** Lona ou cúpula em gomos. O último par curva a lona: para fora vira cúpula, para dentro vira tenda. */
function canopy(top: number, y: number, rx: number, ry: number, count: number, colors: readonly string[], trims: readonly string[], [cx, cy]: Point): string {
  const at = (i: number): Point => {
    const a = Math.PI * (1 - i / count);
    return [32 + Math.cos(a) * rx, y + Math.sin(a) * ry];
  };
  const bend = ([px, py]: Point): string => xy([32 + (px - 32) * cx, top + (py - top) * cy]);
  const panels = Array.from({ length: count }, (_, i) => {
    const [p, q] = [at(i), at(i + 1)];
    const light = 0.16 - (i / (count - 1)) * 0.44;
    const middle: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 7.2];
    return (
      shape(`M32 ${top}Q${bend(p)} ${xy(p)}A${rx} ${ry} 0 0 0 ${xy(q)}Q${bend(q)} 32 ${top}Z`, tone(colors[i % colors.length]!, light), 'stroke-width="1.1"') +
      shape(`M${xy(p)}v2.4Q${xy(middle)} ${xy([q[0], q[1] + 2.4])}v-2.4A${rx} ${ry} 0 0 1 ${xy(p)}Z`, tone(trims[i % trims.length]!, Math.min(0, light)), 'stroke-width="1.2"')
    );
  });
  const [l, r] = [at(0), at(count)];
  return panels.join('') + line(`M${xy(l)}Q${bend(l)} 32 ${top}Q${bend(r)} ${xy(r)}`, INK, 1.7);
}

function bandstand(): string {
  const post = (x: number, y: number, h: number, w = 2.4): string => tube(`M${x} ${y}V${y - h}`, C.white, w, 2.6);
  const pennants = [C.yellow, C.teal, C.pink, C.blue, C.yellow, C.teal, C.pink];
  return (
    ground(C.grass, 49, 31, 11.3) + contactShadow(42, 55, 21, 5) +
    shape('M6 46V52C6 61 58 61 58 52V46Z', C.stone) + flat('M57.4 48V52C57 55.6 50 57.6 42 58.2Q48 54 48 50Z', SHADE, 0.26) +
    oval(32, 46, 26, 8, C.woodLight) + dot(27, 45, 17, tone(C.woodLight, 0.4), 4) +
    post(19, 41, 20, 1.6) + post(45, 41, 20, 1.6) + line('M19 35.5H45M19 39.5H45', INK, 2.6) + line('M19 35.5H45M19 39.5H45', tone(C.white, -0.15), 1) +
    // Guarda-corpo dos lados, com a entrada livre na frente.
    [[9, 46, 21, 51.4], [43, 51.4, 55, 46]].map(([a, b, c, d]) => {
      const rails = `M${a} ${b! - 8}L${c} ${d! - 8}M${a} ${b! - 3}L${c} ${d! - 3}M${(a! + c!) / 2} ${(b! + d!) / 2 - 8}V${(b! + d!) / 2}`;
      return line(rails, INK, 3.6) + line(rails, C.white, 1.4);
    }).join('') +
    post(9, 47, 24) + post(55, 47, 24) + post(21, 52.4, 26) + post(43, 52.4, 26) +
    shape('M23.5 54H40.5V57.5H23.5Z', tone(C.stone, 0.35), 'stroke-width="1.4"') + shape('M22 57.5H42V61.5H22Z', tone(C.stone, 0.2), 'stroke-width="1.4"') +
    line('M10 28.5Q32 45 54 28.5', INK, 1.2) +
    pennants.map((color, i) => {
      const t = (i + 0.5) / 7;
      const x = 10 + t * 44;
      const y = 28.5 + 33 * t * (1 - t);
      return shape(`M${(x - 2.7).toFixed(1)} ${y.toFixed(1)}h5.4l-2.7 6.6Z`, color, 'stroke-width="1"');
    }).join('') +
    canopy(6, 22, 28.5, 7, 7, [C.teal, C.cream], [C.cream, C.teal], [1.02, 0.1]) +
    line('M9.5 19Q13 11.5 22 8.8', tone(C.teal, 0.45), 2) +
    shape('M28.5 7L30 3.6H34L35.5 7Q32 8.4 28.5 7Z', C.cream, 'stroke-width="1.3"') + ball(32, 2.8, 2.1, C.yellow, 'stroke-width="1.2"')
  );
}

function mermaid(): string {
  const pale = '#f0c39a';
  const tail = '#3fb3a6';
  const hair = '#dd6a3a';
  const thin = 'stroke-width="1.4"';
  return (
    ground(C.grass, 50.5, 30, 9.8) + contactShadow(42, 55, 19, 5) +
    // Rocha.
    shape('M8 55L10 47L18 41L30 43L42 41L51 46L55 55Q44 61 31 61Q17 60.5 8 55Z', C.stoneDark) + flat('M10.5 47.5L18 42.2L29 44L22 50L11 53Z', tone(C.stoneDark, 0.35)) + flat('M42 42L50.3 46.4L54 54.6Q48 58 41 59.5L44 50Z', SHADE, 0.27) + line('M22 50L25 59M44 50L41 58', tone(C.stoneDark, -0.4), 1.1) +
    // Cabelo atrás.
    shape('M25 4C14 4 12 13 13 20C13.5 27 10 30 12 36C18 38 22 34 23 28H33C38 25 37 6 25 4Z', hair) + line('M16 15C16 24 14 28 15 33M19 22C19 27 18 30 17.5 33', tone(hair, -0.3), 1.2) +
    // Cauda.
    shape('M50.5 28C44 26.5 38.5 21 39.5 13.5C46 13.5 49.5 16.5 51.5 21C53 16 57 12.5 62 13.5C63.5 20.5 59.5 26.5 53 28.5Z', tail) + line('M49.5 25Q44 21 42.5 16.5M53.5 25Q58 21 59.5 16.5', tone(tail, -0.32), 1.2) +
    shape('M19 34C16 46 29 52 41 49.5C51 47 55.5 38 53.5 27.5H49.5C49 35 46 38 41 38C37 38 35.5 36.5 34.5 33Z', tail) +
    flat('M53 29C54.5 38 50.5 46 41 48.7C34 50.4 26 49 22 45C30 47 38 46 43 43C48 40 51 35 51.3 28.5Z', SHADE, 0.2) +
    line('M22 39q2.6 3 5.2 0q2.6 3 5.2 0M26 43.5q2.6 3 5.2 0q2.6 3 5.2 0M36.5 41.5q2.4 2.6 4.8 0M39.5 45q2.4 2 4.8 -1M45 40.5q2.4 1.4 4.2 -1.6M48 35.5q1.8 1.2 3.8 -.6', tone(tail, -0.36), 1.2) +
    // Corpete de escamas até o ombro.
    shape('M20.5 23Q26.5 20.5 32.5 23Q35 29 34.8 35Q27 39.5 18.8 35.5Q18.5 29 20.5 23Z', tone(tail, 0.2), thin) + flat('M32.5 24Q34.5 30 34.2 34.8Q32 36.3 29 37Q31.5 30 30.5 23Z', SHADE, 0.18) +
    // Cabeça.
    shape('M26 6C32.5 6 34.8 10 34.3 14.5C33.8 19.5 30.5 22 27 22C22 22 18.8 18.5 19 13.5C19.2 9 22 6 26 6Z', pale, thin) + flat('M33.6 15C33 19 30.5 21.3 27 21.4C30 19 31.5 15.5 31 11Z', SHADE, 0.16) +
    line('M23 14.5q1.5 1.6 3 0M29 14.5q1.4 1.6 2.8 0M25.8 18.2q1.6 1.4 3 0', INK, 1.3) +
    shape('M18.4 15C17 7 22 4.5 26 4.5C32 4.5 35.5 8 34.8 13C32 12.5 29 10.8 27.5 8.5C26 12 22 14.5 18.4 15Z', hair, thin) +
    // Braços segurando a concha.
    line('M21 25.5C17.5 30 19.5 33.5 26 32.5M32.5 25.5C37 29 35.5 33 30 32.5', INK, 5.2) + line('M21 25.5C17.5 30 19.5 33.5 26 32.5M32.5 25.5C37 29 35.5 33 30 32.5', pale, 2.6) +
    shape('M28 36L22.5 31C21.5 27 24.5 24.5 28 24.5C31.5 24.5 34.5 27 33.5 31Z', C.pink, thin) + line('M28 35V26.5M27.5 34.5L24.6 28M28.5 34.5L31.4 28', tone(C.pink, -0.35), 1) +
    ball(20.5, 8.5, 2.4, C.yellow, 'stroke-width="1.2"') +
    sparkle(7, 24, 5) + sparkle(39, 6.5, 4)
  );
}

function carousel(): string {
  const pole = (x: number, top: number, bottom: number): string => tube(`M${x} ${bottom}V${top}`, C.yellow, 1.7, 2.4);
  const orange = '#f0893a';
  const horse = C.pink;
  return (
    ground(C.grass, 50, 31, 10.3) + contactShadow(42, 55, 21, 5) +
    shape('M4.5 47V51.5C4.5 61 59.5 61 59.5 51.5V47Z', C.teal) + flat('M58.8 49V51.5C58.4 55.4 51 57.6 43 58.3Q49 54 49 50.5Z', SHADE, 0.26) +
    [[10, 53.6], [19, 56], [29, 57], [39, 56.8], [49, 55], [56, 52]].map(([x, y]) => dot(x!, y!, 1.5, '#ffe08a')).join('') +
    oval(32, 47, 27.5, 8, C.woodLight) + dot(27, 46, 18, tone(C.woodLight, 0.45), 4) +
    // Coluna do meio, com espelhos.
    shape('M26.5 47V24H37.5V47Q32 49 26.5 47Z', C.cream) + flat('M33.5 25H37V47Q35 47.6 33.5 47.8Z', SHADE, 0.22) + shape('M29 41V34Q29 31.5 32 31.5Q35 31.5 35 34V41Z', C.glass, 'stroke-width="1.1"') +
    contactShadow(17, 50.5, 8, 1.8) + contactShadow(49, 51, 6, 1.6) +
    pole(16, 22, 50.5) + pole(49.5, 22, 51) +
    // Peixe com sela.
    placed(
      shape('M9 0L16 -6.5Q14.2 0 16 6.5Z', tone(orange, -0.12)) + shape('M-6 -6.5Q0 -12.5 6 -5.5Z', tone(orange, -0.12)) +
        shape('M-12 0C-7 -9.5 6 -8.5 11 0C6 8.5 -7 9.5 -12 0Z', orange) + flat('M-10 1.6C-5 7.5 5 6.5 9.5 .8C4 4 -5 4.4 -10 1.6Z', '#ffd9a0') +
        shape('M-2.5 -6.8Q1 -7.6 4.5 -6L4 -1Q.5 .4 -2 -1.2Z', C.teal, 'stroke-width="1.1"') + ball(-7, -1.5, 1.9, '#fffdf4', 'stroke-width=".9"') + dot(-7.2, -1.4, 1, INK),
      15.5, 40, 0.86,
    ) +
    // Cavalo-marinho.
    placed(
      line('M1 6C5 12 -1 16 -3.5 13C-5 11 -2.5 9.4 -1.2 11', INK, 5.6) + line('M1 6C5 12 -1 16 -3.5 13C-5 11 -2.5 9.4 -1.2 11', horse, 2.8) +
        shape('M5 -4L10 -3.4L8.6 1.8L4 3Z', C.yellow, 'stroke-width="1.2"') +
        shape('M-2 -13C4 -15 7 -11 6 -6.5C5.6 -4 7.6 -1 6.6 3C5.6 8 1 9.5 -2 7.5C-5.4 5 -4.6 0 -1.8 -3.6L-3 -6L-10 -5.4Q-11.6 -7.4 -10 -9L-5.6 -9.8Q-4.6 -12.2 -2 -13Z', horse) +
        shape('M-2 -13L0 -17L2.4 -14.6L5.6 -15.4L5 -11.6Z', C.yellow, 'stroke-width="1.2"') + line('M-2.4 1.5Q.5 3 3 1.6M-2.6 5Q0 6.4 2.4 5.2', tone(horse, -0.32), 1.1) + dot(-1.6, -9, 1.3, INK),
      49, 42.5, 0.86,
    ) +
    canopy(5, 18, 29.5, 5.2, 9, [C.red, C.cream], [C.cream, C.red], [0.5, 0.62]) +
    ball(32, 3.8, 2.8, C.yellow, 'stroke-width="1.4"') + sparkle(8.5, 7, 4.8) + sparkle(56, 7.5, 4.2)
  );
}

function whale(): string {
  const outline: readonly Point[] = [
    [4.5, 41], [5.5, 34], [10, 28], [16.5, 24.5], [23.5, 24], [30.5, 26.5], [36.5, 30.5], [42.5, 32.5], [47, 29.5], [48, 23.5],
    [42.5, 21], [39.5, 15.5], [45.5, 13], [51.5, 16.5], [56, 11.5], [61, 12.5], [60.5, 19], [56, 23.5],
    [56.5, 30], [55.5, 37], [52, 43.5], [46.5, 49], [39.5, 52.5], [32, 54], [24, 54.5], [16, 54], [9, 50.5], [5, 46],
  ];
  const inner: readonly Point[] = [[8, 38], [11, 31.5], [17, 27.5], [24, 27.5], [30.5, 30.5], [36.5, 34.5], [43, 36], [48, 33.5], [50.5, 28], [52, 34], [48.5, 40], [42, 44], [34, 45], [25, 44.5], [15, 44]];
  const stems = 'M19.5 25C19.5 13 15 6 6.5 13.5M19.5 25C19.5 13 24 6 32.5 13.5M19.5 25V7';
  return (
    ground(C.grass, 50.5, 31, 9.8) + contactShadow(40, 56, 22, 4.5) +
    line(stems, INK, 3.4) + line(stems, C.leaf, 1.5) +
    shape(lobes(outline), tone(C.leaf, -0.26)) + flat(lobes(inner), C.leaf) +
    flat(lobes([[42.5, 16.5], [46, 15.5], [50, 19.5], [48, 21.5]]), C.leaf) + flat(lobes([[55, 16], [58.5, 14], [59, 17], [55, 20]]), C.leaf) +
    flat(lobes([[11, 34], [15, 29.5], [21, 28.5], [25, 30.5], [20, 33], [15, 36]]), tone(C.leaf, 0.34)) +
    // Barriga clara.
    flat(lobes([[8, 45.5], [14, 44.5], [20, 46], [26, 47], [32, 47.5], [36, 49], [31, 52], [24, 52.6], [16, 52], [10, 49.5]]), tone(C.leafLight, 0.3)) +
    line('M5.5 42.5Q13 46.5 20.5 41.5', '#2c5733', 1.9) +
    ball(17, 37, 2.9, C.white, 'stroke-width="1.3"') + dot(16.5, 37.2, 1.6, INK) + dot(16, 36.5, 0.6, '#ffffff') +
    shape(lobes([[28, 42.5], [33.5, 42], [37.5, 45], [40, 50], [35, 52.5], [30.5, 49]]), tone(C.leaf, -0.1), 'stroke-width="1.4"') +
    line('M35 37.5q2 -2 4 0M43 40.5q2 -2 4 0M28 36q2 -2 4 0', tone(C.leaf, -0.38), 1.1) +
    blooms([[6.1, 15, 3.9, C.white], [33.2, 15, 3.9, C.white], [11.5, 8, 4.3, C.white], [27.5, 8, 4.3, C.white], [19.5, 6.6, 4.6, C.white]], 1.2) +
    blooms([[11, 56, 3.8, C.pink], [47, 56.5, 3.8, C.yellow], [55.5, 50.5, 3.6, C.pink]], 1.1)
  );
}

/** Folha de coqueiro caindo para a direita, com a beira recortada. */
const FROND = 'M0 0C3.5 -8 13 -9 18.5 2.5L14.6 .4L14.4 4.6L10.6 -.4L9.4 3.8L6.4 -.6L4 2.8Z';

/** Coqueiro do pé (x, y) até a copa (cx, cy). */
export function palm(x: number, y: number, cx: number, cy: number, s = 0.75): string {
  const bend: Point = [x + (cx - x) * 0.25, y + (cy - y) * 0.6];
  const at = (t: number, dx: number): Point => [x * (1 - t) ** 2 + 2 * t * (1 - t) * bend[0] + cx * t * t + dx, y * (1 - t) ** 2 + 2 * t * (1 - t) * bend[1] + cy * t * t];
  const rings = [0.16, 0.33, 0.5, 0.67].map((t) => `M${xy(at(t, -1.8 + t))}q${(1.8 - t).toFixed(1)} 1.4 ${(3.6 - t * 2).toFixed(1)} 0`).join('');
  const frond = (flip: number, rotate: number, color: string): string =>
    `<path d="${FROND}" fill="${color}" stroke-width="${(1.4 / s).toFixed(1)}" transform="translate(${xy([cx, cy])}) scale(${flip * s} ${s}) rotate(${rotate})"/>`;
  return (
    shape(`M${xy(at(0, -3))}Q${xy([bend[0] - 2, bend[1]])} ${xy(at(1, -1.3))}H${(cx + 1.3).toFixed(1)}Q${xy([bend[0] + 2, bend[1]])} ${xy(at(0, 3))}Q${xy(at(0, 0)).replace(/\S+$/, (t) => String(Number(t) + 1.6))} ${xy(at(0, -3))}Z`, C.woodLight, 'stroke-width="1.4"') +
    line(rings, tone(C.woodLight, -0.42), 1.2) +
    frond(1, -48, tone(C.leaf, -0.2)) + frond(-1, -48, C.leaf) + frond(1, 34, tone(C.leaf, -0.2)) + frond(-1, 34, C.leaf) +
    ball(cx + 1.6, cy + 2.4, 2, C.wood, 'stroke-width="1.2"') + ball(cx - 1.8, cy + 2.2, 2, C.wood, 'stroke-width="1.2"') +
    frond(1, -8, tone(C.leaf, -0.06)) + frond(-1, -8, C.leafLight)
  );
}

function hammock(): string {
  const [l, r, y] = [17.5, 46.5, 36];
  const hang = (low: number, back = false): string => (back ? `C${r - 3} ${low} ${l + 3} ${low} ${l} ${y}` : `M${l} ${y}C${l + 3} ${low} ${r - 3} ${low} ${r} ${y}`);
  const lows = [38.5, 42, 45.5, 49, 52.5, 56];
  const cloth = lows.slice(1).map((low, i) => flat(`${hang(lows[i]!)}${hang(low, true)}Z`, tone(i % 2 ? C.cream : C.red, i < 2 ? -0.18 : i === 3 ? 0 : 0.04))).join('');
  const edge = (t: number): Point => {
    const k = 3 * t * (1 - t);
    return [l * (1 - t) ** 3 + k * ((1 - t) * (l + 3) + t * (r - 3)) + r * t ** 3, y * ((1 - t) ** 3 + t ** 3) + k * lows[5]!];
  };
  const fringe = Array.from({ length: 11 }, (_, i) => `M${xy(edge(0.1 + i * 0.08))}v3.2`).join('');
  return (
    ground(C.sand, 50, 31, 10.5) + contactShadow(33, 56, 15, 3) + contactShadow(21, 53, 6, 1.8) + contactShadow(49, 53, 6, 1.8) +
    palm(18, 52, 11.8, 18, 0.6) + palm(46, 52, 52.2, 18, 0.6) +
    line(`M14.6 33.4L${l} ${y}M49.4 33.4L${r} ${y}`, INK, 3.8) + line(`M14.6 33.4L${l} ${y}M49.4 33.4L${r} ${y}`, C.rope, 1.8) +
    tube(fringe, C.cream, 1.4, 2) + cloth +
    line(`${hang(lows[0]!)}M${l} ${y}${hang(lows[5]!).slice(`M${l} ${y}`.length)}`, INK, 1.6)
  );
}

function balloon(): string {
  const gores: readonly (readonly [number, number, string, number])[] = [[-1, -0.7, C.teal, 0.12], [0.7, 1, C.teal, -0.28], [-0.7, -0.26, C.cream, 0], [0.26, 0.7, C.cream, -0.16], [-0.26, 0.26, C.red, 0]];
  const down = (f: number): string => `C${xy([32 + 27 * f, 3])} ${xy([32 + 25 * f, 27])} ${xy([32 + 4.6 * f, 42])}`;
  const up = (f: number): string => `L${xy([32 + 4.6 * f, 42])}C${xy([32 + 25 * f, 27])} ${xy([32 + 27 * f, 3])} 32 3Z`;
  const tether = (x: number, y: number, peg: number): string => line(`M${x} ${y}L${peg} 55`, INK, 2.8) + line(`M${x} ${y}L${peg} 55`, C.rope, 1.2) + tube(`M${peg} 57V52.6`, C.wood, 1.8, 2.2);
  return (
    ground(C.grass, 51, 30, 9.6) + contactShadow(36, 58, 12, 2.8) +
    blooms([[13, 46.4, 3.4, C.pink], [50, 45.8, 3.2, C.yellow]], 1.1) +
    tether(26, 49.6, 9.5) + tether(38, 49.6, 54.5) +
    line('M28 42L26 50M36 42L38 50M31 42L30.6 50M33 42L33.4 50', INK, 1.3) +
    shape('M32 41.6Q35 45 33.6 47.6Q32 49 30.4 47.6Q29 45 32 41.6Z', '#ffb03a', 'stroke-width="1.1"') +
    gores.map(([a, b, color, light]) => shape(`M32 3${down(a)}${up(b)}`, tone(color, light), 'stroke-width="1.2"')).join('') +
    flat('M33 3.4C52 4 56 26 36.4 41.6H33.6C47 26 46 9 33 3.4Z', SHADE, 0.13) + line('M15.4 19Q15.8 11.5 21.5 7.4', tone(C.teal, 0.6), 2.2) +
    line(`M32 3${down(-1)}${up(1)}`, INK, 1.7) +
    shape('M26.8 40.6H37.2L36.4 43.8H27.6Z', C.yellow, 'stroke-width="1.3"') + ball(32, 3.2, 1.9, C.yellow, 'stroke-width="1.3"') +
    // Cesto de vime.
    shape('M25 50.5H39L37.4 59.4Q32 61 26.6 59.4Z', C.woodLight) + flat('M38.2 51L36.8 59Q35 59.6 33.4 59.8Q35 55 35 51Z', SHADE, 0.24) +
    line('M26 53.6H38.4M26.4 56.6H37.8M28.8 51.5L29.4 59.6M32 51.5V60M35.2 51.5L34.6 59.6', tone(C.woodLight, -0.4), 1) +
    tube('M25 50.2H39', C.wood, 1.8, 2.4)
  );
}

function compass(): string {
  const pale = tone(C.stone, 0.5);
  const gold = C.yellow;
  const at = (radius: number, turn: number): Point => [32 + Math.cos(turn * Math.PI / 4) * radius, 44 + Math.sin(turn * Math.PI / 4) * radius * 0.5];
  const spike = (turn: number, tip: number, base: number, color: string): string =>
    flat(poly([32, 44], at(base, turn - 0.5), at(tip, turn)), tone(color, 0.18)) + flat(poly([32, 44], at(base, turn + 0.5), at(tip, turn)), tone(color, -0.3)) +
    line(`M${xy(at(base, turn - 0.5))}L${xy(at(tip, turn))}L${xy(at(base, turn + 0.5))}`, INK, 1.1);
  const joints = Array.from({ length: 16 }, (_, i) => `M${xy(at(27.6, i / 2))}L${xy(at(31, i / 2))}`).join('');
  const hoop = (rx: number, ry: number, rotate: number, color: string): string => {
    const at0 = `cx="32" cy="18.5" rx="${rx}" ry="${ry}" fill="none" transform="rotate(${rotate} 32 18.5)"`;
    return `<ellipse ${at0} stroke-width="4"/><ellipse ${at0} stroke="${color}" stroke-width="1.7"/>`;
  };
  return (
    ground(pale, 44, 31, 15.5) + line(joints, tone(pale, -0.3), 1.1) +
    oval(32, 44, 27.4, 13.7, tone(pale, 0.45), `stroke="${tone(C.blue, -0.1)}" stroke-width="1.6"`) +
    [1, 3, 5, 7].map((t) => spike(t, 21, 9, gold)).join('') + [0, 2, 4, 6].map((t) => spike(t, 26.5, 9, C.blue)).join('') +
    // Pedestal e esfera armilar.
    dot(37, 46, 9, SHADE, 3, 0.25) + shape('M26 44.5L28 40H36L38 44.5Q32 47.6 26 44.5Z', C.stone) + shape('M29.4 41L30.4 32H33.6L34.6 41Q32 42.2 29.4 41Z', tone(gold, -0.14), 'stroke-width="1.4"') +
    tube('M22.5 32.5L41.5 4.5', tone(gold, -0.2), 1.5, 2.3) +
    hoop(13.5, 13.5, 0, gold) + hoop(4.6, 13.2, 34, tone(gold, -0.16)) + hoop(13.2, 4.4, 34, tone(gold, 0.3)) +
    ball(32, 18.5, 3.6, C.blue, 'stroke-width="1.4"') + dot(30.9, 17.3, 1.2, '#cfe4f8') +
    line('M20.6 15Q22 10.4 26 8.2', '#fff3c4', 1.2) +
    sparkle(9, 14, 5) + sparkle(54.5, 23, 4)
  );
}

/** Enfeites que chegaram com o catálogo grande, do mais simples ao mais caro. */
export const EXTRA_DRAWINGS = {
  stones: stones(),
  fence: fence(),
  flowerpot: flowerpot(),
  topiary: topiary(),
  lamp: lamp(),
  buoys: buoys(),
  picnic: picnic(),
  cherry: cherry(),
  arch: arch(),
  boatbed: boatbed(),
  fountain: fountain(),
  windmill: windmill(),
  bandstand: bandstand(),
  mermaid: mermaid(),
  carousel: carousel(),
  whale: whale(),
  hammock: hammock(),
  balloon: balloon(),
  compass: compass(),
} satisfies Partial<Record<DecorationId, string>>;
