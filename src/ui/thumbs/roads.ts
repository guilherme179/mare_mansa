import { C, SHADE, ball, flat, ground, line, shape, thumb, tone } from './draw';
import { blooms, bush, tuft } from './decorationsExtra';

/** A rua vem de baixo, larga, faz a curva e some no fundo. */
const LANE = 'M12 54.4C10 44 22 41 30 36.6C37 32.8 35 28 29 23.6L37 21.6C48 27 50 34.6 42 40.4C35 45.4 36 50 38 57.4Q24 59.4 12 54.4Z';

const scene = (color: string, floor: string, extra: string): string =>
  ground(C.grass, 39, 31, 19.5) + shape(LANE, color, 'stroke-width="1.8"') + floor + extra;

const curb = line(LANE, tone(C.stoneDark, -0.35), 5) + line(LANE, tone(C.stone, 0.25), 3);


const stones = (color: string): string =>
  [[18, 51.6], [26, 53.6], [33, 53.2], [22, 46.6], [30, 47.4], [28, 42], [36, 42.6], [34, 37.4], [42, 37.4], [40, 32], [35.4, 27.4]]
    .map(([x, y]) => shape(`M${x! - 3.4} ${y}q.5 -2.3 3.4 -2.3t3.4 2.3q-.5 2 -3.4 2t-3.4 -2Z`, color, 'stroke-width="1.1"')).join('');

const pebbles = [[18, 50], [24, 53], [31, 52], [23, 46], [30, 46], [33, 42], [37, 39], [40, 35], [39, 30], [35, 26]].map(([x, y]) => ball(x!, y!, 1.1, tone(C.stone, 0.1), 'stroke="none"')).join('');

const lamp = (x: number, y: number): string =>
  line(`M${x} ${y}V${y - 25}`, tone(C.iron, -0.3), 4) + line(`M${x} ${y}V${y - 25}`, C.iron, 1.8) + ball(x, y - 28, 4.6, '#ffe9a8', 'stroke-width="1.6"') + flat(`M${x - 4} ${y - 31}h8l-4 -4Z`, tone(C.iron, -0.2));

const DRAWINGS = [
  scene(C.path, flat('M18 55.4C18 47 28 44 35 39C41 34.6 40 28.6 33.6 23L35.4 22.4C44 28 45 35 38 40.4C31 45 25 48 25.4 56.6Z', SHADE, 0.16), bush(13, 32, 7, 5.4, 6, C.leaf) + tuft(50, 46)),
  scene(tone(C.sand, -0.18), curb + pebbles, bush(13, 32, 7, 5.4, 6, C.leaf) + tuft(50, 47)),
  scene(tone(C.stoneDark, -0.25), stones(tone(C.stone, 0.25)), lamp(15, 38) + tuft(51, 47)),
  scene(C.cream, line('M14.6 50.6q5.6 -3.4 11 0t11 .6M19 44.4q5 -3.2 9.4 0t8.6 -.6M29 38.4q4 -2.8 7.6 0t7.6 -1.4M35 32q3.4 -2.6 6 0t4.6 .4M31.6 25.8q3 -2 8.6 .4', tone(C.deep, -0.35), 2.4), lamp(15, 38) + blooms([[48, 48, 4.4, C.pink], [54, 43.6, 3.8, C.yellow]], 1.3)),
];

/** Estradas em cada piso, de 1 a 4. */
export const roadsIcon = (level: number): string => thumb(DRAWINGS[level - 1] ?? DRAWINGS[0]!);
