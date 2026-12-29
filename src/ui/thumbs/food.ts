import { C, SHADE, ball, dot, flat, group, line, placed, shape, tone } from './draw';

/** Peças de comida que aparecem tanto na horta quanto nos pratos. */
export const HERB = '#4f9f45';

export const tomato = (x: number, y: number, scale = 1, stroke = 1.6): string =>
  placed(
    shape('M0 -8.5C5 -11.5 12.5 -8.5 12.5 0C12.5 8 6.5 11 0 11C-6.5 11 -12.5 8 -12.5 0C-12.5 -8.5 -5 -11.5 0 -8.5Z', C.red) +
      flat('M9 -7C14 1 8 10 -5 9.5C5 7 9.5 1 9 -7Z', SHADE, 0.24) + dot(-6, -2.5, 2.6, '#ffb09c', 3.4) +
      shape('M0 -8L-7.5 -8.5L-4 -5.5L-5 -.5L0 -4.5L5 -.5L4 -5.5L7.5 -8.5L1.5 -8.5L1 -13L-1.5 -13Z', HERB, 'stroke-width="1.2"'),
    x, y, scale, 0, stroke,
  );

/** Rodela de limão vista de frente. */
export const limeSlice = (x: number, y: number, r: number, squash = 1, rotate = 0): string =>
  placed(
    group(
      ball(0, 0, 10, '#6fae3a') + dot(0, 0, 8.4, '#f4f8cf') +
        [0, 60, 120, 180, 240, 300].map((a) => `<path d="M0 -1.2L3.4 -6.4Q0 -8.6 -3.4 -6.4Z" fill="#b9da62" stroke="none" transform="rotate(${a})"/>`).join(''),
      `transform="scale(1 ${squash})"`,
    ),
    x, y, r / 10, rotate, 1.4,
  );

const LEAF = 'M0 7V1.5L-1.8 2.6A2.1 2.1 0 0 1-5.8 3A2.3 2.3 0 0 1-8-.6A2.2 2.2 0 0 1-6.6-4.4A2.1 2.1 0 0 1-2.9-4.4A2.2 2.2 0 0 1-3-8.4A3 3 0 0 1 3-8.4A2.2 2.2 0 0 1 2.9-4.4A2.1 2.1 0 0 1 6.6-4.4A2.2 2.2 0 0 1 8-.6A2.3 2.3 0 0 1 5.8 3A2.1 2.1 0 0 1 1.8 2.6L0 1.5';

/** Folhinha recortada de coentro. */
export const sprig = (x: number, y: number, scale = 1, rotate = 0, color = HERB, lit = true): string =>
  placed(
    shape(LEAF, color) + (lit ? flat('M-7 -2.4Q-5.5 -5.5 -2.6 -2.6Q-4 -7.5 -.4 -9Q-1.6 -5 -.6 -1.4Q-4 -3 -7 -2.4Z', tone(color, 0.38)) : ''),
    x, y, scale, rotate, 1.2,
  );

/** Fios de vapor subindo de um prato quente. */
export const steam = (x: number, y: number, height: number, wave = 3): string => {
  const h = height / 2;
  const d = `M${x} ${y}q${-wave} ${-h / 2} 0 ${-h}t0 ${-h}`;
  return line(d, '#a08f8a', 4.6) + line(d, '#fffdf6', 2.6);
};
