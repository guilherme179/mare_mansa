/** Curvas suaves no plano da vila. */
export type Point = readonly [u: number, v: number];

/** Uma rua ou trilha: por onde passa e metade da largura. */
export interface Path {
  points: readonly Point[];
  half: number;
}

/** Curva que passa por todos os pontos (Catmull-Rom), em um trecho para cada par de vizinhos. */
export function smoothStretches(points: readonly Point[], step = 0.6): Point[][] {
  return points.slice(1).map((b, i) => {
    const a = points[i]!;
    // Nas pontas, o vizinho que falta é um espelho do outro lado.
    const before = points[i - 1] ?? [2 * a[0] - b[0], 2 * a[1] - b[1]];
    const after = points[i + 2] ?? [2 * b[0] - a[0], 2 * b[1] - a[1]];
    const count = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    const at = (t: number, k: 0 | 1): number =>
      0.5 * (2 * a[k] + (b[k] - before[k]) * t + (2 * before[k] - 5 * a[k] + 4 * b[k] - after[k]) * t * t + (3 * a[k] - before[k] - 3 * b[k] + after[k]) * t ** 3);
    return Array.from({ length: count + 1 }, (_, n): Point => [at(n / count, 0), at(n / count, 1)]);
  });
}

/** Distância de um ponto a um segmento. */
export function toSegment(u: number, v: number, [au, av]: Point, [bu, bv]: Point): number {
  const [du, dv] = [bu - au, bv - av];
  const length = du * du + dv * dv;
  const t = length ? Math.min(1, Math.max(0, ((u - au) * du + (v - av) * dv) / length)) : 0;
  return Math.hypot(u - au - du * t, v - av - dv * t);
}
