import { INK, SHADE, blend, dot, flat, group, line, oval, shape, tone, xy, type Point } from './thumbs/draw';

/** Desenho próprio de cada espécie, em SVG, com a mesma luz e o mesmo contorno das miniaturas. */
interface Look {
  back: string;
  belly: string;
  fin: string;
  /** Altura do corpo acima e abaixo do meio. */
  up: number;
  down: number;
  tail: 'forked' | 'square' | 'round';
  /** Barbatanas de cima: início e fim no corpo (0 a 1), altura e quantos espinhos. */
  dorsal: readonly (readonly [from: number, to: number, height: number, spikes: number])[];
  /** Pintas, listras e linha lateral. */
  marks: string;
  flat?: boolean;
}

const spots = (color: string, ...points: readonly (readonly [number, number, number])[]): string =>
  points.map(([x, y, r]) => dot(x, y, r, color)).join('');

const LOOKS: Record<string, Look> = {
  sardinha: {
    back: '#4f86b0', belly: '#e9f1f3', fin: '#6f9dbd', up: 5.6, down: 6, tail: 'forked', dorsal: [[0.42, 0.62, 4.5, 0]],
    marks: spots('#2f5f86', [15, 15.4, 0.9], [18.5, 15.1, 0.9], [22, 15.1, 0.8], [25.4, 15.4, 0.7]),
  },
  manjuba: {
    back: '#a9bfb0', belly: '#f3f5ee', fin: '#c9b98a', up: 4.2, down: 4.6, tail: 'forked', dorsal: [[0.5, 0.66, 3.6, 0]],
    marks: line('M13 16Q22 15.2 31 16', '#ffffff', 2.6) + line('M13 15.9Q22 15.1 31 15.9', '#7d99a8', 0.8),
  },
  tainha: {
    back: '#7f9170', belly: '#eef0dc', fin: '#93a07c', up: 7, down: 7, tail: 'forked', dorsal: [[0.34, 0.5, 5.6, 2], [0.62, 0.76, 3.8, 0]],
    marks: line('M14 12.7Q22 11.6 28.5 14.2M13.5 15.2Q22 14.3 30.5 15.8M14 17.8Q22 17.3 29.5 17.4', '#56684c', 0.9),
  },
  corvina: {
    back: '#d29a3c', belly: '#fbe8b8', fin: '#e0a63f', up: 9.4, down: 6.6, tail: 'square', dorsal: [[0.28, 0.52, 5.6, 3], [0.54, 0.86, 3.6, 0]],
    marks: line('M17 9.5L14.5 14.5M20.5 9.5L17.5 16M24 10.8L21 16.5M27 12.5L24.5 16.5', '#a26c1f', 0.9),
  },
  robalo: {
    back: '#6f8f9f', belly: '#f0f1e4', fin: '#e2b64b', up: 7.2, down: 6.6, tail: 'square', dorsal: [[0.33, 0.54, 6, 3], [0.6, 0.78, 4.6, 0]],
    marks: line('M13.5 14.2Q22 12.6 32.5 16', '#2c3b45', 1.5),
  },
  pescada: {
    back: '#d98a84', belly: '#fdeae2', fin: '#c8736e', up: 6.8, down: 6.2, tail: 'round', dorsal: [[0.32, 0.5, 5.4, 2], [0.54, 0.84, 3.4, 0]],
    marks: line('M13.5 14.6Q22 12.8 32 16', '#b3625f', 0.9) + spots('#fff6ee', [18, 12.4, 0.7], [22, 12, 0.7], [26, 13, 0.6]),
  },
  linguado: {
    back: '#b48d5c', belly: '#c9a673', fin: '#94703f', up: 9.6, down: 9.6, tail: 'round', dorsal: [], flat: true,
    marks: spots('#7e5a33', [17.5, 10.5, 1.5], [24, 12, 1.3], [20.5, 20.5, 1.6], [15, 20.5, 1.1], [27, 18.5, 1.1]) + spots('#f3dcae', [21, 15.5, 1.3], [25, 15.5, 0.8], [16, 14.5, 0.9]),
  },
  garoupa: {
    back: '#c95f3b', belly: '#f6c79a', fin: '#a9452b', up: 10, down: 9, tail: 'round', dorsal: [[0.24, 0.58, 5, 4], [0.6, 0.84, 4, 0]],
    marks: spots('#8d3420', [17, 9.5, 1.3], [21.5, 11.5, 1.5], [26, 12, 1.2], [18, 14.5, 1], [23.5, 16, 1.2], [28.5, 15.5, 0.9]) + spots('#ffe3b8', [20, 19.5, 0.8], [25, 19.5, 0.7]),
  },
};

const MOUTH: Point = [3.2, 16.4];
const END = 32;

/** Curva de cima (`side` -1) ou de baixo (1) do corpo, da boca ao rabo. */
function curve(height: number, side: 1 | -1): readonly [Point, Point] {
  const control = 16 + (side * height) / 0.75;
  return [[7.5, control], [23, 16 + (side * height) / 0.95]];
}

function along([a, b]: readonly [Point, Point], t: number): Point {
  const s = 1 - t;
  const at = (i: 0 | 1): number => s ** 3 * MOUTH[i] + 3 * s * s * t * a[i] + 3 * s * t * t * b[i] + t ** 3 * [END, 15][i]!;
  return [at(0), at(1)];
}

const TAILS: Record<Look['tail'], string> = {
  forked: 'M30 15C35 13.5 38 9.5 41.5 7Q39.5 16 41.5 25.5C38 23 35 18.5 30 17.5Z',
  square: 'M30 15C34 13.5 37 10 40.5 8.5Q39 16 40.5 24C37 22.5 34 18.5 30 17.5Z',
  round: 'M30 15C33 12.5 36 9.5 39 10Q43.5 16 39 22.5C36 23 33 20 30 17.5Z',
};
const TAIL_RAYS = 'M33.5 15.5L38 12.5M34 16.4H39M33.5 17.3L38 20.5';

function dorsalFin(top: readonly [Point, Point], [from, to, height, spikes]: Look['dorsal'][number]): string {
  const [x0, y0] = along(top, from);
  const [x1, y1] = along(top, to);
  if (!spikes) return `M${xy([x0, y0 + 1.5])}Q${xy([x0 + (x1 - x0) * 0.25, y0 - height])} ${xy([x1, y1 - height * 0.75])}Q${xy([x1 - 1.2, y1 - 1])} ${xy([x1 + 0.5, y1 + 1.5])}Z`;
  let d = `M${xy([x0, y0 + 1.5])}`;
  for (let i = 0; i < spikes; i++) {
    const [px, py] = along(top, from + ((to - from) * (i + 0.7)) / spikes);
    const [qx, qy] = along(top, from + ((to - from) * (i + 1)) / spikes);
    d += `L${xy([px, py - height * (1 - 0.45 * (i / spikes))])}L${xy([qx, qy - (i === spikes - 1 ? -1.5 : height * 0.3)])}`;
  }
  return `${d}Z`;
}

export function fishIcon(speciesId: string, hidden = false): string {
  const look = LOOKS[speciesId] ?? LOOKS.sardinha!;
  const top = curve(look.up, -1);
  const bottom = curve(look.down, 1);
  const upper = `M${xy(MOUTH)}C${xy(top[0])} ${xy(top[1])} ${END} 15L${END} 17.5`;
  const lower = `C${xy(bottom[1])} ${xy(bottom[0])} ${xy(MOUTH)}Z`;
  const body = `${upper}${lower}`;
  const fin = hidden ? '#a99a7b' : look.fin;
  const fins =
    shape(TAILS[look.tail], fin) +
    (look.flat
      ? // O linguado é achatado: a barbatana dá a volta no corpo.
        shape(`M8 ${16 - look.up * 0.75}Q17 ${16 - look.up * 2.1} 30 13.5V19Q17 ${16 + look.up * 2.1} 8 ${16 + look.up * 0.75}Z`, fin)
      : look.dorsal.map((d) => shape(dorsalFin(top, d), fin, 'stroke-width="1.1"')).join('') +
        shape(`M22 ${16 + look.down * 0.7}L27.5 ${16 + look.down * 0.95}L27 ${16 + look.down * 0.3}Z`, fin) +
        shape(`M12.5 ${16 + look.down * 0.8}L17.5 ${16 + look.down * 1.25}L18.5 ${16 + look.down * 0.8}Z`, fin));
  const eye = (x: number, y: number, r: number): string => oval(x, y, r, r, '#fffdf4', 'stroke-width="1"') + dot(x - 0.2, y, r * 0.58, INK) + dot(x - 0.6, y - 0.6, r * 0.22, '#ffffff');
  const detail = hidden
    ? shape(body, '#b7a98c') + group(line('M-3 -3a3 3 0 1 1 4.3 2.7q-1.3 .7 -1.3 2.3M0 5.1v.1', '#fff6e0', 2.2), `transform="translate(18 16) scale(${Math.min(1.25, look.up / 6.5).toFixed(2)})"`)
    : flat(body, look.back) +
      flat(`M${xy(MOUTH)}Q17 ${16 + look.down * 0.1} ${END} 16.5V17.5${lower}`, look.belly) +
      flat(`M${xy([6, 16 + look.down * 0.42])}Q18 ${16 + look.down * 0.85} 30 17.8${lower.replace(/ [\d.]+ [\d.]+Z$/, ` ${xy([6, 16 + look.down * 0.42])}Z`)}`, SHADE, 0.13) +
      flat(`M${xy([8, 16 - look.up * 0.66])}C${xy([13, 16 - look.up * 1.02])} ${xy([20, 16 - look.up * 0.98])} ${xy([25, 16 - look.up * 0.6])}C${xy([19, 16 - look.up * 0.72])} ${xy([13, 16 - look.up * 0.72])} ${xy([8, 16 - look.up * 0.66])}Z`, blend(look.back, '#ffffff', 0.5), 0.75) +
      look.marks +
      line(TAIL_RAYS, tone(look.fin, -0.3), 0.7) +
      shape(body, 'none') +
      line(`M12.3 ${16 - look.up * 0.5}Q14.3 16 12.3 ${16 + look.down * 0.55}`, tone(look.back, -0.4), 1) +
      line(`M3.7 17.3Q5.5 18.2 7 17.5`, INK, 0.9) +
      shape('M15 17.8C18 16.8 20.5 18.2 21 20.5C18.5 21.5 16 20.5 15 17.8Z', look.fin, 'stroke-width="1"') +
      (look.flat ? eye(9.3, 14.8, 1.9) + eye(9.8, 10.9, 1.7) : eye(8.7, 14.6, 2.1));
  return `<svg class="fish-icon" viewBox="0 0 44 32" aria-hidden="true"><g stroke="${hidden ? '#8f7f61' : INK}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${fins}${detail}</g></svg>`;
}
