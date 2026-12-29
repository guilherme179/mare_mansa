import type { DecorationId } from '../../data/decorations';
import { C, INK, ball, contactShadow, dot, flat, ground, group, line, miniFish, oval, shape, sparkle, thumb, tone, tube, xy } from './draw';
import { box, castShadow, view } from './house';

const flower = (x: number, y: number, r: number, color: string): string =>
  shape(
    [0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const b = a + (Math.PI * 2) / 5;
      const [p, q] = [a, b].map((t) => [x + Math.cos(t) * r * 0.7, y + Math.sin(t) * r * 0.7] as const);
      return `${i ? '' : `M${xy(p!)}`}A${(r * 0.52).toFixed(1)} ${(r * 0.52).toFixed(1)} 0 1 1 ${xy(q!)}`;
    }).join('') + 'Z',
    color,
    'stroke-width="1.4"',
  ) + dot(x, y, r * 0.38, color === C.yellow ? '#c9772b' : '#ffd97a');

function flowerbed(): string {
  const v = view(7, 42);
  const leaves = (z: number, y: number): string =>
    [2, 9, 16, 23, 30, 37].map((x, i) => ball(...v(x, y, z), 5, i % 2 ? C.leaf : C.leafLight, 'stroke-width="1.4"')).join('');
  return (
    ground(C.grass, 48) +
    castShadow(v, 39, 14, 6) +
    box(v, [0, 0, 0], [39, 9, 14], C.wood) +
    line(`M${xy(v(0, 4.5))}L${xy(v(39, 4.5))}`, tone(C.wood, -0.35), 1.1) +
    leaves(10, 11) +
    [C.white, C.red, C.yellow].map((color, i) => flower(...v(4 + i * 14, 20, 10), 6.5, color)).join('') +
    leaves(2, 10) +
    [C.red, C.yellow, C.pink].map((color, i) => flower(...v(5 + i * 13.5, 14, 0), 7, color)).join('')
  );
}

function bench(): string {
  const v = view(9, 44);
  const legs = 'stroke-width="1.4"';
  const slat = (y: number, z: number, h: number, d: number, color: string): string => box(v, [-1, y, z], [39, h, d], color, 'stroke-width="1.6"');
  return (
    ground(C.grass, 49) +
    castShadow(v, 36, 12, 7) +
    [2, 32].map((x) => box(v, [x, 0, 12], [3, 27, 2], C.iron, legs)).join('') +
    slat(14.5, 11, 5, 1.5, C.wood) +
    slat(21.5, 11, 5, 1.5, C.woodLight) +
    [2, 32].map((x) => box(v, [x, 0, 0], [3, 9, 2], C.iron, legs)).join('') +
    slat(9, 5, 2.2, 5, C.wood) +
    slat(9, -1, 2.2, 5, C.woodLight)
  );
}

const flag = (): string =>
  ground(C.grass, 52, 24, 8) +
  contactShadow(28, 53, 14) +
  shape('M12 51l2 -7h14l2 7q-9 4.5 -18 0Z', C.stone) + oval(21, 44, 7, 2.6, tone(C.stone, 0.35), 'stroke-width="1.4"') +
  tube('M21 44V7', C.wood, 2.4) +
  ball(21, 5.5, 3, C.yellow) +
  shape('M22.5 9.5C30 5.5 35 14 43 11C49 8.8 53 8 57 9.5V32C52 30 48 31 43 33.5C35 37 30 28 22.5 32Z', C.teal) +
  flat('M30 10.5C35 14 39 13 43 11C44 18 44 26 43 33.5C38 35.5 34 33 31 31C32 24 32 17 30 10.5Z', INK, 0.14) +
  miniFish(39, 21.5, 1.05, C.yellow, 4, 1.4);

const umbrella = (): string =>
  ground(C.sand, 51, 30, 9.5) +
  contactShadow(38, 52, 17, 5) +
  shape('M31 51L51 47L60 52L40 57.5Z', C.blue, 'stroke-width="1.5"') + flat('M36 49.9L40 49.1L49.5 54.8L45.5 55.9Z', C.cream) +
  tube('M24 51L29 12', C.white, 2.4) +
  // Gomos alternados, mais escuros do lado da sombra.
  shape('M4 25C7 12 18 5 30.5 7C44 9 53 19 53 32Q46 26 41 30Q35 23 28.5 27.5Q22 21 16.5 25.5Q10 21 4 25Z', C.red) +
  flat('M30.3 7.3C22 10 17.5 17 16.7 25Q22 21 28.4 27C31.5 20 32 13 30.3 7.3Z', C.cream) +
  flat('M31 7.3C40 12 42 21 41.3 29.3Q46 26 52.3 31C52 19 44 9.5 31 7.3Z', tone(C.cream, -0.12)) +
  flat('M30.8 7.5C38 13 41.5 21 41 29.3Q35 23.5 28.8 27C32 20 32.3 13 30.8 7.5Z', INK, 0.12) +
  line('M30.5 7C22 10 17 17 16.5 25.5M30.5 7C32.5 13 32 20 28.5 27.5M30.5 7C39 12 42 21 41 30', C.woodDark, 1.1) +
  line('M4 25C7 12 18 5 30.5 7C44 9 53 19 53 32', INK, 1.6) +
  ball(30.5, 6, 2, C.yellow, 'stroke-width="1.4"') +
  ball(13, 51.5, 5.5, C.yellow) + flat('M10 47.5Q14.5 51 11.5 56.5Q7.5 54.5 7.9 50Z', C.red) + dot(15, 49, 1.2, '#ffffff', 1.2, 0.8);

function garland(): string {
  const bulbs = [
    [14.5, 21, C.yellow],
    [25.5, 26.5, C.red],
    [37, 26.5, C.teal],
    [48.5, 20.5, C.pink],
  ] as const;
  return (
    ground(C.grass, 52, 30, 8) +
    contactShadow(12, 53, 7) + contactShadow(56, 53, 5, 1.6) +
    tube('M7 53V12M57 51V12', C.wood, 2.8) +
    shape('M4 12l3 -5l3 5ZM54 12l3 -5l3 5Z', C.roof, 'stroke-width="1.5"') +
    line('M7 13Q32 30 57 12', INK, 1.7) +
    bulbs.map(([x, y, color]) => dot(x, y + 5, 9, tone(color, 0.5), 9, 0.5)).join('') +
    bulbs.map(([x, y, color]) =>
      shape(`M${x} ${y - 2}c7 3 6.5 13 0 15c-6.5 -2 -7 -12 0 -15Z`, color, 'stroke-width="1.5"') +
      shape(`M${x - 2.2} ${y - 5}h4.4v4h-4.4Z`, C.iron, 'stroke-width="1"') +
      dot(x - 1.8, y + 4.5, 1.4, '#fffbe6', 2.3),
    ).join('')
  );
}

function palmTree(x: number, y: number, lean: number, height: number, scale: number): string {
  const [tx, ty] = [x + lean, y - height];
  const trunk = `M${x} ${y}Q${x + lean * 0.1} ${y - height * 0.6} ${tx} ${ty}`;
  const rings = [0.2, 0.4, 0.6, 0.8].map((t) => {
    const px = x + 2 * t * (1 - t) * lean * 0.1 + t * t * lean;
    const py = y - (2 * t * (1 - t) * 0.6 + t * t) * height;
    return `M${px - 2.2} ${py}l4.4 -1`;
  }).join('');
  const frond = (rotate: number, flip: number, color: string): string =>
    group(shape('M0 0C5 -8 15 -8 21 3C17 1.5 16 2 15.5 4C13 1 11 1.5 10.5 3.5C8 .5 5 .5 0 0Z', color, 'stroke-width="1.5"'), `transform="translate(${tx} ${ty}) scale(${scale * flip} ${scale}) rotate(${rotate})"`);
  return (
    tube(trunk, C.wood, 4) + line(rings, tone(C.wood, -0.4), 1.2) +
    frond(-42, -1, tone(C.leaf, -0.12)) + frond(-42, 1, tone(C.leaf, -0.2)) +
    frond(34, -1, C.leaf) + frond(34, 1, tone(C.leaf, -0.15)) +
    frond(-8, -1, C.leafLight) + frond(-8, 1, C.leaf) +
    ball(tx - 2, ty + 2.5, 2.4, C.woodDark, 'stroke-width="1.3"') + ball(tx + 2.5, ty + 2.8, 2.4, C.woodDark, 'stroke-width="1.3"')
  );
}

const palm = (): string =>
  ground(C.sand, 51, 29, 9.5) + contactShadow(35, 52, 17, 4.5) + palmTree(47, 52, 0.5, 25, 0.72) + palmTree(24, 53, 4, 38, 1);

function well(): string {
  const stone = (x: number, y: number, w: number, color: string): string => shape(`M${x} ${y}h${w}v5.5h-${w}Z`, color, 'stroke-width="1"');
  return (
    ground(C.grass, 50) +
    contactShadow(40, 52, 20, 6) +
    shape('M13 41V53C13 59.5 47 59.5 47 53V41Z', C.stone) +
    flat('M37 45V57.5C43 56.5 46.3 55 46.3 53V41Z', '#3a2340', 0.25) +
    stone(17, 47.5, 8, tone(C.stone, 0.25)) + stone(26.5, 48, 8, C.stoneDark) + stone(36, 47.5, 7, tone(C.stoneDark, -0.15)) + stone(21.5, 53, 9, tone(C.stoneDark, 0.1)) +
    oval(30, 41, 17, 6, tone(C.stone, 0.4)) +
    oval(30, 41.3, 12.5, 4, tone(C.blue, -0.25), 'stroke-width="1.4"') + dot(27, 42.5, 6.5, C.shallow, 1.7) +
    tube('M15.5 41V20M44.5 41V20', C.wood, 2.8) +
    tube('M15 27H45', C.woodLight, 2.2, 2.6) +
    line('M30 27V32', INK, 1.3) +
    shape('M25.5 32h9l-1.3 7h-6.4Z', C.woodLight) + line('M26.3 35.5h7.5', C.iron, 1.4) +
    // Telhado de quatro águas: a face da esquerda pega sol.
    shape('M30 4L8 21L34 25.5Z', C.roof) + shape('M30 4L34 25.5L52 19Z', tone(C.roof, -0.32)) +
    line('M22.7 9.7L31.3 11.3M15.3 15.3L32.6 18.3', tone(C.roof, -0.35), 1.2) +
    flat('M29 6.5L12.5 19.3L17 20Z', tone(C.roof, 0.35))
  );
}

function statue(): string {
  const v = view(13, 47);
  const gold = '#f2b632';
  return (
    ground(C.grass, 50) +
    castShadow(v, 27, 15, 8) +
    box(v, [0, 0, 0], [27, 6, 15], C.stoneDark) +
    box(v, [4, 6, 3], [19, 6, 9], C.stone) +
    // Peixe dourado saltando para o sol.
    shape('M38 34C46 33 51 37 54 43C48 43 45 42 42.5 40C42.5 43 41 46 37 48.5C33 44 33 38 36 33Z', tone(gold, -0.2)) +
    shape('M29 9C36 3 45 5 48 12C44 13 42 15 41 18Z', tone(gold, -0.12)) +
    shape('M11 13C15 5 29 4 36 13C43 22 43 32 38.5 38C28 38 17 32 13.5 24C15 21 13.5 17 11 13Z', gold) +
    flat('M14.5 24.3C18 32 28 37 38 37.2C39 35.8 39.9 34 40.3 32C30 31 21 27 14.5 24.3Z', tone(gold, 0.55)) +
    flat('M31 9C40 17 43 28 38.5 37.3C41 28 38 17 31 9Z', C.woodDark, 0.2) +
    line('M25 11.5Q28 18 22.5 25', tone(gold, -0.45), 1.5) +
    line('M30 17q2.5 2 1.5 5M34 22q2.5 2 1.5 5M29 24q2.5 2 1.5 5', tone(gold, -0.35), 1.3) +
    shape('M25 27C28 26 32 28 33 32C29 33.5 26 32 25 27Z', tone(gold, -0.15), 'stroke-width="1.4"') +
    dot(19, 15, 2.4, INK) + dot(18.3, 14.3, 0.8, '#ffffff') +
    sparkle(10, 34, 5) + sparkle(53, 22, 5.5)
  );
}

const DRAWINGS: Record<DecorationId, string> = {
  flowerbed: flowerbed(),
  bench: bench(),
  flag: flag(),
  umbrella: umbrella(),
  garland: garland(),
  palm: palm(),
  well: well(),
  statue: statue(),
};

/** Miniatura de cada enfeite da vila. */
export const decorationIcon = (id: DecorationId): string => thumb(DRAWINGS[id]);
