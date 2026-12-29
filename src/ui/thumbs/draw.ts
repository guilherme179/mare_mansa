import { PALETTE } from '../../config/palette';

/**
 * Traços comuns às miniaturas: quadro de 64 × 64, sol no alto à esquerda, contorno marrom.
 * Nada aqui usa `id` (gradientes, recortes): a mesma miniatura pode se repetir na página.
 */
export type Point = readonly [number, number];

const { water, ...solid } = PALETTE;
const hex = (value: number): string => `#${value.toString(16).padStart(6, '0')}`;
const table = <T extends Record<string, number>>(colors: T) =>
  Object.fromEntries(Object.entries(colors).map(([name, value]) => [name, hex(value)])) as Record<keyof T, string>;

/** As cores do modelo 3D, prontas para o SVG. */
export const C = table({ ...solid, ...water });
export const INK = '#4a3326';
export const SHADE = '#3a2340';

export function blend(from: string, to: string, t: number): string {
  const [a, b] = [from, to].map((color) => parseInt(color.slice(1), 16)) as [number, number];
  const channel = (shift: number): number => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t) << shift;
  return hex(channel(16) + channel(8) + channel(0));
}

/** Clareia rumo ao sol (`t` > 0) ou escurece rumo a uma sombra arroxeada (`t` < 0). */
export const tone = (color: string, t: number): string => blend(color, t > 0 ? '#fff4cf' : SHADE, Math.abs(t));

const n = (value: number): string => String(Math.round(value * 10) / 10);
export const xy = ([x, y]: Point): string => `${n(x)} ${n(y)}`;
export const poly = (...points: Point[]): string => `M${points.map(xy).join('L')}Z`;

/** Forma com contorno, herdado do quadro. */
export const shape = (d: string, fill: string, attrs = ''): string => `<path d="${d}" fill="${fill}"${attrs && ` ${attrs}`}/>`;
/** Mancha sem contorno: luz, sombra e detalhes. */
export const flat = (d: string, fill: string, opacity = 1): string =>
  `<path d="${d}" fill="${fill}" stroke="none"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
export const line = (d: string, color: string, width: number, opacity = 1): string =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
/** Traço grosso com contorno: varas, postes, cabos. */
export const tube = (d: string, color: string, width: number, edge = 2.8): string => line(d, INK, width + edge) + line(d, color, width);

export const oval = (x: number, y: number, rx: number, ry: number, fill: string, attrs = ''): string =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${attrs && ` ${attrs}`}/>`;
export const ball = (x: number, y: number, r: number, fill: string, attrs = ''): string => oval(x, y, r, r, fill, attrs);
export const dot = (x: number, y: number, rx: number, fill: string, ry = rx, opacity = 1): string =>
  oval(x, y, rx, ry, fill, `stroke="none"${opacity < 1 ? ` opacity="${opacity}"` : ''}`);

export const group = (body: string, attrs: string): string => `<g ${attrs}>${body}</g>`;
/** Move e escala mantendo a espessura do contorno. */
export const placed = (body: string, x: number, y: number, scale = 1, rotate = 0, stroke = 1.6): string =>
  group(body, `transform="translate(${n(x)} ${n(y)})${rotate ? ` rotate(${rotate})` : ''} scale(${scale})" stroke-width="${n(stroke / Math.abs(scale))}"`);

/** Pedaço de chão redondo, como a base de uma maquete. */
export function ground(color: string, y = 49, rx = 30, ry = 10.5): string {
  const edge = tone(color, -0.38);
  return (
    `<g stroke="${edge}" stroke-width="1.4">` +
    shape(`M${n(32 - rx)} ${y}V${y + 3}A${rx} ${ry} 0 0 0 ${n(32 + rx)} ${y + 3}V${y}Z`, tone(color, -0.25)) +
    oval(32, y, rx, ry, color) +
    '</g>' +
    dot(25, y - 2, rx * 0.62, tone(color, 0.28), ry * 0.55)
  );
}

/** Rodela de mar com espuma. */
export const sea = (y = 47): string =>
  ground(C.shallow, y) + line(`M7 ${y + 3}q4 -3 8 0M47 ${y + 6}q4 -3 8 0M20 ${y + 7.5}q3 -2.5 6 0`, C.foam, 1.8);

export const contactShadow = (x: number, y: number, rx: number, ry = rx * 0.32): string => dot(x, y, rx, SHADE, ry, 0.22);

/** Brilho de quatro pontas. */
export const sparkle = (x: number, y: number, r: number, color = '#fff7d8'): string => {
  const k = r * 0.22;
  return shape(
    `M${n(x)} ${n(y - r)}L${n(x + k)} ${n(y - k)}L${n(x + r)} ${n(y)}L${n(x + k)} ${n(y + k)}L${n(x)} ${n(y + r)}L${n(x - k)} ${n(y + k)}L${n(x - r)} ${n(y)}L${n(x - k)} ${n(y - k)}Z`,
    color,
    'stroke-width="1"',
  );
};

/** Peixinho de enfeite, virado para a esquerda e centrado na origem. */
const FISH_BODY = 'M-9 0C-5 -6.5 4 -5.5 7 -1L12 -5Q10.5 0 12 5L7 1C4 5.5 -5 6.5 -9 0Z';
export const miniFish = (x: number, y: number, scale: number, color: string, rotate = 0, stroke = 1.3): string =>
  placed(
    shape(FISH_BODY, color) + flat('M-7.5 .8C-4 5 3 4.5 6 1C2 2.5 -4 2.5 -7.5 .8Z', tone(color, 0.55)) + dot(-4.8, -0.9, 1.1, INK),
    x, y, scale, rotate, stroke,
  );

export const coin = (x: number, y: number, r = 5): string =>
  oval(x, y, r, r * 0.62, C.yellow, 'stroke="#96630f" stroke-width="1.3"') + dot(x - r * 0.1, y - r * 0.08, r * 0.6, '#ffe08a', r * 0.32);

/** Fecha o quadro. O contorno padrão desce para todas as formas. */
export const thumb = (body: string): string =>
  `<svg class="thumb" viewBox="0 0 64 64" aria-hidden="true"><g stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
