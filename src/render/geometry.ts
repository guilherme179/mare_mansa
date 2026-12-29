import { BoxGeometry, BufferAttribute, BufferGeometry } from 'three';

/** Abaixo deste raio o canto tem só um ou dois pixels: vira caixa simples. */
const MIN_VISIBLE_RADIUS = 0.015;
/** O chanfro reto come mais canto que a curva; um pouco menor, os dois se parecem. */
const CHAMFER = 0.8;

/** Cada canto da caixa tem três vértices, um por eixo; a ligação entre eles é sempre a mesma. */
const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1] as const);
const at = (corner: number, axis: number): number => corner * 3 + axis;

const CHAMFER_INDEX = ((): number[] => {
  const point = (i: number): number[] => CORNERS[Math.floor(i / 3)]!.map((s, axis) => s * (axis === i % 3 ? 2 : 1));
  const index: number[] = [];
  /** Acrescenta o triângulo com a frente virada para fora. */
  const triangle = (a: number, b: number, c: number): void => {
    const [p, q, r] = [point(a), point(b), point(c)] as [number[], number[], number[]];
    const [ux, uy, uz] = [q[0]! - p[0]!, q[1]! - p[1]!, q[2]! - p[2]!];
    const [vx, vy, vz] = [r[0]! - p[0]!, r[1]! - p[1]!, r[2]! - p[2]!];
    const out = (uy * vz - uz * vy) * p[0]! + (uz * vx - ux * vz) * p[1]! + (ux * vy - uy * vx) * p[2]!;
    index.push(a, ...(out > 0 ? [b, c] : [c, b]));
  };
  const quad = (a: number, b: number, c: number, d: number): void => {
    triangle(a, b, c);
    triangle(b, d, c);
  };
  for (let axis = 0; axis < 3; axis++) {
    const [b1, b2] = [1 << ((axis + 1) % 3), 1 << ((axis + 2) % 3)];
    // Duas faces por eixo.
    for (const base of [0, 1 << axis]) quad(at(base, axis), at(base | b1, axis), at(base | b2, axis), at(base | b1 | b2, axis));
    // Quatro chanfros paralelos ao eixo.
    for (const base of [0, b1, b2, b1 | b2]) {
      const far = base | (1 << axis);
      quad(at(base, (axis + 1) % 3), at(far, (axis + 1) % 3), at(base, (axis + 2) % 3), at(far, (axis + 2) % 3));
    }
  }
  for (let c = 0; c < 8; c++) triangle(at(c, 0), at(c, 1), at(c, 2));
  return index;
})();

/**
 * Caixa de cantos suaves com 44 triângulos (a arredondada de verdade usa 300).
 * As normais são as das faces, então a luz corre pelo chanfro como numa curva.
 */
export function softBox(width: number, height: number, depth: number, radius: number): BufferGeometry {
  if (radius < MIN_VISIBLE_RADIUS) return new BoxGeometry(width, height, depth);
  const inset = radius * CHAMFER;
  const half = [width / 2, height / 2, depth / 2];
  const position = new Float32Array(72);
  const normal = new Float32Array(72);
  CORNERS.forEach((corner, c) => {
    for (let axis = 0; axis < 3; axis++) {
      const i = at(c, axis) * 3;
      for (let k = 0; k < 3; k++) position[i + k] = corner[k]! * (half[k]! - (k === axis ? 0 : inset));
      normal[i + axis] = corner[axis]!;
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normal, 3));
  geometry.setIndex(CHAMFER_INDEX);
  return geometry;
}

/** Divisões da esfera conforme o tamanho: olho e florzinha não precisam das mesmas de uma cabeça. */
export function sphereDetail(radius: number): [number, number] {
  if (radius < 0.06) return [6, 4];
  if (radius < 0.12) return [8, 5];
  if (radius < 0.2) return [10, 7];
  return [12, 9];
}
