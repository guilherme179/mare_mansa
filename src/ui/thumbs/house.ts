import { C, INK, SHADE, blend, flat, line, poly, shape, tone, tube, xy, type Point } from './draw';

/** Projeta (x ao longo da fachada, altura, profundidade) no quadro. A fachada olha para a luz; o lado direito fica na sombra. */
export type View = (x: number, y: number, z?: number) => Point;
export const view = (left: number, base: number, scale = 1): View => (x, y, z = 0) => [
  left + scale * (0.92 * x + 0.7 * z),
  base + scale * (0.27 * x - 0.4 * z - y),
];

/** Retângulo na fachada (ou num plano paralelo a ela, a `z` de distância). */
export const front = (v: View, x: number, y: number, w: number, h: number, z = 0): string =>
  poly(v(x, y + h, z), v(x + w, y + h, z), v(x + w, y, z), v(x, y, z));
/** Retângulo na parede da direita. */
export const side = (v: View, x: number, y: number, z: number, d: number, h: number): string =>
  poly(v(x, y + h, z), v(x, y + h, z + d), v(x, y, z + d), v(x, y, z));
const top = (v: View, x: number, y: number, z: number, w: number, d: number): string =>
  poly(v(x, y, z), v(x + w, y, z), v(x + w, y, z + d), v(x, y, z + d));

export const box = (v: View, [x, y, z]: readonly [number, number, number], [w, h, d]: readonly [number, number, number], color: string, attrs = ''): string =>
  shape(side(v, x + w, y, z, d, h), tone(color, -0.3), attrs) + shape(front(v, x, y, w, h, z), color, attrs) + shape(top(v, x, y + h, z, w, d), tone(color, 0.32), attrs);

/** Sombra que a construção joga no chão, para a direita. */
export const castShadow = (v: View, w: number, d: number, length = 9): string =>
  flat(poly(v(w, 0, 0), v(w + length, 0, -1), v(w + length, 0, d - 3), v(w, 0, d)), SHADE, 0.22);

/** Água do telhado virada para a frente, com fileiras de telhas arredondadas. */
export function roof(v: View, w: number, d: number, h: number, rise: number, colors: readonly [string, string], over = 2): string {
  const drop = (rise * over) / (d / 2);
  const at = (u: number, t: number): Point => v(-over + u * (w + over * 2), h - drop + t * (rise + drop), -over + t * (d / 2 + over));
  const rows = 3;
  const columns = 5;
  // O segundo tom aparece de leve: contraste forte vira ruído em tamanho pequeno.
  const shades = [colors[0], blend(colors[0], colors[1], 0.5)] as const;
  let tiles = '';
  for (let r = 0; r < rows; r++) {
    const [low, high] = [(r - 0.12 * Math.sign(r)) / rows, (r + 1) / rows];
    const offset = r % 2 ? -0.5 : 0;
    for (let k = 0; k < columns + (r % 2); k++) {
      const u0 = Math.max(0, (k + offset) / columns);
      const u1 = Math.min(1, (k + offset + 1) / columns);
      const color = tone(shades[(r + k * 2) % 3 === 0 ? 1 : 0], 0.02 + r * 0.1);
      const bend = low + 0.14;
      tiles += shape(
        `M${xy(at(u0, high))}L${xy(at(u1, high))}L${xy(at(u1, bend))}Q${xy(at(u1, low))} ${xy(at((u0 + u1) / 2, low))}Q${xy(at(u0, low))} ${xy(at(u0, bend))}Z`,
        color,
      );
    }
  }
  const edge = w + over;
  const eave = h - drop;
  const board = 2.6;
  return (
    // Beiral do lado: a tábua que acompanha a cumeeira.
    shape(
      poly(v(edge, eave, -over), v(edge, h + rise, d / 2), v(edge, eave, d + over), v(edge, eave - board, d + over), v(edge, h + rise - board * 1.3, d / 2), v(edge, eave - board, -over)),
      tone(colors[1], -0.3),
    ) +
    shape(poly(at(0, 0), at(1, 0), at(1, 1), at(0, 1)), tone(colors[1], -0.45)) +
    `<g stroke="${tone(colors[0], -0.36)}" stroke-width=".8">${tiles}</g>` +
    line(poly(at(0, 0), at(1, 0), at(1, 1), at(0, 1)), INK, 1.6) +
    tube(`M${xy(v(-over, h + rise, d / 2))}L${xy(v(edge, h + rise, d / 2))}`, tone(colors[0], 0.3), 1.6, 2.4)
  );
}

export interface HouseOptions {
  view: View;
  w: number;
  h: number;
  d: number;
  rise: number;
  wall: string;
  post: string;
  roof: readonly [string, string];
  /** Desenho das paredes: tábuas deitadas ou blocos de pedra. */
  texture?: 'planks' | 'stone';
}

function texture({ view: v, w, h, d, wall, texture: kind = 'planks' }: HouseOptions): string {
  const rows = kind === 'stone' ? 4 : Math.round(h / 4.5);
  let front = '';
  let shaded = '';
  for (let r = 1; r < rows; r++) {
    const y = (r * h) / rows;
    front += `M${xy(v(0, y))}L${xy(v(w, y))}`;
    shaded += `M${xy(v(w, y))}L${xy(v(w, y, d))}`;
  }
  if (kind === 'stone') {
    for (let r = 0; r < rows; r++) {
      for (let x = r % 2 ? 4 : 8; x < w; x += 8) front += `M${xy(v(x, (r * h) / rows))}L${xy(v(x, ((r + 1) * h) / rows))}`;
      for (let z = r % 2 ? 5 : 10; z < d; z += 10) shaded += `M${xy(v(w, (r * h) / rows, z))}L${xy(v(w, ((r + 1) * h) / rows, z))}`;
    }
  }
  return line(front, tone(wall, -0.24), 0.9) + line(shaded, tone(wall, -0.5), 0.9);
}

/** Corpo e telhado de uma casa. `facade` entra entre a parede e o telhado; `above`, por cima dele. */
export function house(options: HouseOptions, facade = '', above = ''): string {
  const { view: v, w, h, d, rise, wall, post } = options;
  const thin = 'stroke-width="1"';
  return (
    castShadow(v, w, d) +
    shape(poly(v(w, 0), v(w, h), v(w, h + rise, d / 2), v(w, h, d), v(w, 0, d)), tone(wall, -0.3)) +
    shape(front(v, 0, 0, w, h), wall) +
    texture(options) +
    shape(front(v, 0, 0, 2.2, h), post, thin) +
    shape(front(v, w - 2.2, 0, 2.2, h), post, thin) +
    shape(side(v, w, 0, 0, 2.4, h), tone(post, -0.3), thin) +
    facade +
    flat(front(v, 0, h - 4.5, w, 4.5), SHADE, 0.25) +
    roof(v, w, d, h, rise, options.roof) +
    above
  );
}

export const door = (v: View, x: number, w: number, h: number, color: string): string =>
  shape(front(v, x, 0, w, h), color, 'stroke-width="1.5"') +
  flat(front(v, x + 1.5, h * 0.52, w - 3, h * 0.34), tone(color, 0.28)) +
  flat(front(v, x + 1.5, h * 0.12, w - 3, h * 0.3), tone(color, 0.14)) +
  flat(front(v, x + w - 2.2, h * 0.42, 1.4, 1.6), C.yellow);

export const pane = (v: View, x: number, y: number, w: number, h: number, frame: string = C.white, z = 0): string =>
  shape(front(v, x, y, w, h, z), frame, 'stroke-width="1.5"') +
  flat(front(v, x + 1.3, y + 1.3, w - 2.6, h - 2.6, z), C.glass) +
  flat(poly(v(x + 1.3, y + h - 1.3, z), v(x + w * 0.6, y + h - 1.3, z), v(x + 1.3, y + h * 0.35, z)), '#e4f8fb');

/** Chaminé apoiada na água do telhado. */
export const chimney = (v: View, x: number, y: number, h: number, color: string): string =>
  box(v, [x, y, 6], [5, h, 4], color, 'stroke-width="1.5"') + box(v, [x - 0.8, y + h, 5.2], [6.6, 1.8, 5.6], tone(color, -0.2), 'stroke-width="1.5"');

export const smoke = (x: number, y: number): string =>
  `<g stroke="#8f8a92" stroke-width="1.2">${shape(
    `M${x} ${y}c-4 -1 -3.5 -5 0 -5c-1 -4 4 -6 6 -3c4 -2 7 2 5 4.5c1 3 -3 4 -5 2.5c-1 2 -4 2.5 -6 1Z`,
    '#f3efe6',
  )}</g>`;
