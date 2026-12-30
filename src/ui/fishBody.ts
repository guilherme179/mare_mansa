import { INK, SHADE, blend, dot, flat, group, line, oval, shape, tone, xy, type Point } from './thumbs/draw';

/** Peças comuns dos peixes: corpo por estações, barbatanas, olho e a versão escondida. */

/** Barbatana ou pena atrás do corpo; a espessura do contorno é opcional. */
type Fin = readonly [d: string, color: string, stroke?: number];
/** Fio fino com contorno: antenas, filamentos, caudas compridas. */
type Wire = readonly [d: string, color: string, width: number];

/** Um peixe pronto para pintar. A versão escondida usa só `wires`, `fins`, `body` e `ask`. */
export interface FishArt {
  wires?: readonly Wire[];
  fins: readonly Fin[];
  /** Traços sobre as barbatanas, atrás do corpo. */
  rays?: string;
  body: string;
  skin: string;
  face: string;
  /** Lugar e tamanho do ponto de interrogação. */
  ask: readonly [x: number, y: number, scale: number];
}

const HIDDEN = { body: '#b7a98c', fin: '#a99a7b', line: '#8f7f61' };

export const eye = (x: number, y: number, r: number): string => oval(x, y, r, r, '#fffdf4', 'stroke-width="1"') + dot(x - 0.2, y, r * 0.58, INK) + dot(x - 0.6, y - 0.6, r * 0.22, '#ffffff');
export const question = (x: number, y: number, scale: number): string =>
  group(line('M-3 -3a3 3 0 1 1 4.3 2.7q-1.3 .7 -1.3 2.3M0 5.1v.1', '#fff6e0', 2.2), `transform="translate(${x} ${y}) scale(${scale.toFixed(2)})"`);
export const fishFrame = (body: string, hidden: boolean): string =>
  `<svg class="fish-icon" viewBox="0 0 44 32" aria-hidden="true"><g stroke="${hidden ? HIDDEN.line : INK}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

export function renderFish(art: FishArt, hidden: boolean): string {
  const wires = (art.wires ?? []).map(([d, color, width]) => line(d, hidden ? HIDDEN.line : INK, width + 1.5) + line(d, hidden ? HIDDEN.fin : color, width)).join('');
  const fins = art.fins.map(([d, color, stroke]) => shape(d, hidden ? HIDDEN.fin : color, stroke ? `stroke-width="${stroke}"` : '')).join('');
  const skin = hidden ? shape(art.body, HIDDEN.body) + question(...art.ask) : (art.rays ?? '') + art.skin + shape(art.body, 'none') + art.face;
  return fishFrame(wires + fins + skin, hidden);
}

type Spot = readonly [x: number, y: number, r: number];
/** Muitas pintas num traço só por tamanho: pontos de ponta redonda pesam pouco. */
export const pips = (color: string, points: readonly Spot[]): string =>
  [...new Set(points.map(([, , r]) => r))].map((size) => line(points.filter(([, , r]) => r === size).map(([x, y]) => `M${xy([x, y])}h.01`).join(''), color, size * 2)).join('');

/** Curva suave pelos pontos; `before` puxa a saída do primeiro. */
export function smooth(points: readonly Point[], before: Point = points[0]!): string {
  const p = (i: number): Point => (i < 0 ? before : points[Math.min(i, points.length - 1)]!);
  return points.slice(1).map((end, i) => {
    const [a, start, next] = [p(i - 1), p(i), p(i + 2)];
    return `C${xy([start[0] + (end[0] - a[0]) / 6, start[1] + (end[1] - a[1]) / 6])} ${xy([end[0] - (next[0] - start[0]) / 6, end[1] - (next[1] - start[1]) / 6])} ${xy(end)}`;
  }).join('');
}

/** Corpo descrito por estações da boca ao rabo. `f` vai de 0 (costas) a 1 (barriga). */
export type Station = readonly [x: number, top: number, bottom: number];

export class Body {
  constructor(private readonly stations: readonly Station[]) {}

  private row(f: number): Point[] {
    return this.stations.map(([x, top, bottom]) => [x, top + (bottom - top) * f]);
  }

  /** Curva de uma ponta à outra, com o focinho arredondado. */
  private edge(f: number, back = false): string {
    const [, [x, top, bottom]] = this.stations as [Station, Station];
    const row = this.row(f);
    const nose: Point = [x, bottom + (top - bottom) * f];
    if (!back) return smooth(row, nose);
    // De trás para a frente, a curva termina no focinho: o ponto extra vai no fim.
    const turned = [...row].reverse();
    return smooth([...turned, nose]).replace(/C[^C]*$/, '');
  }

  at(x: number, f: number): Point {
    const row = this.row(f);
    let i = 0;
    while (i < row.length - 2 && row[i + 1]![0] < x) i++;
    const [, first] = this.stations as [Station, Station];
    const a: Point = i ? row[i - 1]! : [first[0], first[2] + (first[1] - first[2]) * f];
    const [b, c, d] = [row[i]!, row[i + 1]!, row[Math.min(i + 2, row.length - 1)]!];
    const cubic = (t: number, k: 0 | 1): number => {
      const s = 1 - t;
      return s ** 3 * b[k] + 3 * s * s * t * (b[k] + (c[k] - a[k]) / 6) + 3 * s * t * t * (c[k] - (d[k] - b[k]) / 6) + t ** 3 * c[k];
    };
    let [low, high] = [0, 1];
    for (let n = 0; n < 14; n++) {
      const mid = (low + high) / 2;
      if (cubic(mid, 0) < x) low = mid;
      else high = mid;
    }
    return [x, cubic(low, 1)];
  }

  /** Faixa do corpo inteiro entre duas alturas. */
  band(from: number, to: number): string {
    const end = this.row(to).at(-1)!;
    return `M${xy(this.row(from)[0]!)}${this.edge(from)}L${xy(end)}${this.edge(to, true)}Z`;
  }

  /** Mancha comprida que afina nas pontas. */
  streak(x0: number, x1: number, from: number, to: number): string {
    const steps = [0, 0.2, 0.5, 0.8, 1];
    const row = (f: number): Point[] => steps.map((t) => this.at(x0 + (x1 - x0) * t, from + (f - from) * Math.sin(Math.PI * t)));
    return `M${xy(row(from)[0]!)}${smooth(row(from))}${smooth(row(to).reverse())}Z`;
  }

  /** Linha que acompanha o corpo por alturas dadas. */
  trace(x0: number, x1: number, ...heights: readonly number[]): string {
    const points = heights.map((f, i) => this.at(x0 + ((x1 - x0) * i) / (heights.length - 1), f));
    return `M${xy(points[0]!)}${smooth(points)}`;
  }

  /** Listra em pé, curvada como o corpo. */
  bar(x: number, width: number, from: number, to: number, lean = 0): string {
    const side = (dx: number): Point[] => [0, 0.5, 1].map((t) => this.at(x + dx + lean * t + Math.sin(Math.PI * t) * width * 0.35, from + (to - from) * t));
    const right = side(width / 2).reverse();
    return `M${xy(side(-width / 2)[0]!)}${smooth(side(-width / 2))}L${xy(right[0]!)}${smooth(right)}Z`;
  }

  /** Escamas em meia-lua, em fileiras desencontradas. */
  scales(x0: number, x1: number, rows: readonly number[], step = 3.4, size = 1): string {
    let d = '';
    rows.forEach((f, r) => {
      for (let x = x0 + (r % 2) * step * 0.5; x <= x1; x += step) d += `M${xy(this.at(x, f)).replace(/\S+$/, (y) => (Number(y) - size).toFixed(1))}q${(size * 1.3).toFixed(1)} ${size} 0 ${size * 2}`;
    });
    return d;
  }

  /** Pintas em alturas do corpo. */
  dots(color: string, points: readonly Spot[]): string {
    return pips(color, points.map(([x, f, r]) => [x, this.at(x, f)[1], r]));
  }

  /** Barbatana mole sobre a borda: alturas ao longo dela, com a ponta inclinada para trás. */
  ridge(x0: number, x1: number, heights: readonly number[], side: 1 | -1 = -1, lean = 0): string {
    const f = side < 0 ? 0 : 1;
    const points = heights.map((h, i): Point => {
      const x = x0 + ((x1 - x0) * i) / (heights.length - 1);
      return [x + lean * h, this.at(x, f)[1] + side * h];
    });
    const inside = (x: number): Point => [x, this.at(x, f)[1] - side * 1.3];
    return `M${xy(inside(x0))}L${xy(points[0]!)}${smooth(points)}L${xy(inside(x1))}Z`;
  }

  /** Barbatana de espinhos: uma ponta por altura, da frente para trás. */
  spines(x0: number, x1: number, heights: readonly number[], lean = 0.25): string {
    const step = (x1 - x0) / heights.length;
    const top = (x: number, h: number): Point => [x + lean * h, this.at(x, 0)[1] - h];
    const inside = (x: number): Point => [x, this.at(x, 0)[1] + 1.3];
    return `M${xy(inside(x0))}${heights.map((h, i) => `L${xy(top(x0 + step * (i + 0.45), h))}L${xy(top(x0 + step * (i + 1), i === heights.length - 1 ? 0 : h * 0.55))}`).join('')}L${xy(inside(x1))}Z`;
  }
}

export interface FishSpec {
  body: readonly Station[];
  back: string;
  belly: string;
  /** Altura em que a barriga começa. */
  bellyFrom?: number;
  fin: string;
  fins: (b: Body) => readonly Fin[];
  wires?: readonly Wire[];
  /** Raios das barbatanas, num traço só. */
  rays?: string;
  /** Luz das barbatanas, também atrás do corpo. */
  sheen?: string;
  marks: (b: Body) => string;
  eye: readonly [x: number, y: number, r: number];
  mouth?: string;
  /** Posição da guelra no corpo. */
  gill?: number;
  /** Barbatana do peito, por cima de tudo. */
  pectoral?: readonly [d: string, color?: string];
  over?: string;
  ask?: FishArt['ask'];
}

/** Monta um peixe com a luz de sempre: brilho nas costas, sombra na barriga. */
export function fish(spec: FishSpec): FishArt {
  const b = new Body(spec.body);
  const [first, last] = [spec.body[0]![0], spec.body.at(-1)![0]];
  const span = last - first;
  const tallest = Math.max(...spec.body.map(([, top, bottom]) => bottom - top));
  const middle = first + span * 0.5;
  const [x, y] = b.at(middle, 0.5);
  return {
    ...(spec.wires && { wires: spec.wires }),
    fins: spec.fins(b),
    rays: (spec.sheen ?? '') + (spec.rays ? line(spec.rays, tone(spec.fin, -0.3), 0.7) : ''),
    body: b.band(0, 1),
    skin:
      flat(b.band(0, 1), spec.back) +
      flat(b.band(spec.bellyFrom ?? 0.55, 1), spec.belly) +
      flat(b.streak(first + span * 0.12, last - span * 0.2, 0.09, 0.24), blend(spec.back, '#ffffff', 0.5), 0.75) +
      spec.marks(b) +
      flat(b.band(0.82, 1), SHADE, 0.13),
    face:
      (spec.gill ? line(b.trace(spec.gill, spec.gill, 0.24, 0.76).replace(/C.*/, '') + `Q${xy([spec.gill + 2.2, b.at(spec.gill, 0.5)[1]])} ${xy(b.at(spec.gill, 0.78))}`, tone(spec.back, -0.4), 1) : '') +
      (spec.mouth ? line(spec.mouth, INK, 0.9) : '') +
      (spec.pectoral ? shape(spec.pectoral[0], spec.pectoral[1] ?? spec.fin, 'stroke-width="1"') : '') +
      eye(...spec.eye) +
      (spec.over ?? ''),
    ask: spec.ask ?? [Number(x.toFixed(1)), Number(y.toFixed(1)), Math.min(1.25, tallest / 13)],
  };
}
