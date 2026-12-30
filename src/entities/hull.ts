import { BufferGeometry, Float32BufferAttribute } from 'three';

export interface HullShape {
  length: number;
  beam: number;
  depth: number;
  /** Elevação da proa e da popa. */
  sheer: number;
}

/** Meia largura ao longo do casco (t: 0 = popa, 1 = proa). */
const widthAt = (t: number): number => (t < 0.45 ? 0.72 + 0.28 * Math.sin((t / 0.45) * (Math.PI / 2)) : Math.cos(((t - 0.45) / 0.55) * (Math.PI / 2)) ** 0.7);

export const gunwale = (s: HullShape, t: number): { x: number; y: number; z: number } => ({
  x: (s.beam / 2) * widthAt(t),
  y: s.sheer * (2 * t - 1) ** 2,
  z: (t - 0.5) * s.length,
});

/** Ponto do casco: altura relativa `r` (0 = quilha, 1 = borda) em um dos lados. */
export function hullPoint(s: HullShape, t: number, r: number, side: number): [number, number, number] {
  const g = gunwale(s, t);
  const a = (r * Math.PI) / 2;
  return [side * g.x * Math.sin(a) ** 0.7, g.y - s.depth * Math.cos(a) * (1 - 0.6 * Math.max(0, t - 0.75) * 4), g.z];
}

/** Faixa do casco entre duas alturas relativas (0 = quilha, 1 = borda). */
export function hullBand(s: HullShape, from: number, to: number, sections = 24, rings = 5): BufferGeometry {
  const point = (t: number, r: number, side: number): [number, number, number] => hullPoint(s, t, r, side);
  const vertices: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], flip: boolean): void => {
    vertices.push(...(flip ? [...a, ...c, ...b, ...b, ...c, ...d] : [...a, ...b, ...c, ...b, ...d, ...c]));
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i < sections; i++) {
      for (let j = 0; j < rings; j++) {
        const t0 = i / sections;
        const t1 = (i + 1) / sections;
        const r0 = from + ((to - from) * j) / rings;
        const r1 = from + ((to - from) * (j + 1)) / rings;
        quad(point(t0, r0, side), point(t1, r0, side), point(t0, r1, side), point(t1, r1, side), side > 0);
      }
    }
    // Espelho de popa
    for (let j = 0; j < rings; j++) {
      const r0 = from + ((to - from) * j) / rings;
      const r1 = from + ((to - from) * (j + 1)) / rings;
      const c0 = point(0, r0, side);
      const c1 = point(0, r1, side);
      quad([0, c0[1], c0[2]], c0, [0, c1[1], c1[2]], c1, side > 0);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}
