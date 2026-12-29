import { LAYOUT, TERRAIN } from '../config/world';

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Distância até a cerca da horta: negativa dentro dela. */
export function gardenDistance(u: number, v: number): number {
  const { garden } = LAYOUT;
  const [du, dv] = [u - garden.u, v - garden.v];
  const [cos, sin] = [Math.cos(garden.rotation), Math.sin(garden.rotation)];
  const x = Math.abs(du * cos - dv * sin) - garden.width / 2;
  const z = Math.abs(du * sin + dv * cos) - garden.depth / 2;
  return Math.hypot(Math.max(x, 0), Math.max(z, 0)) + Math.min(Math.max(x, z), 0);
}

/** Distância até o meio do caminho de terra mais próximo. */
export function distanceToPaths(u: number, v: number): number {
  let best = Infinity;
  for (const path of LAYOUT.paths) {
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1]!;
      const [bx, by] = path[i]!;
      const dx = bx - ax;
      const dy = by - ay;
      const t = Math.min(1, Math.max(0, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)));
      best = Math.min(best, Math.hypot(u - ax - dx * t, v - ay - dy * t));
    }
  }
  return best;
}

/** Distância aproximada até a costa: positiva em terra, negativa no mar. */
export function shoreDistance(u: number, v: number): number {
  const { island, islet } = TERRAIN;
  const du = (u - island.u) / island.radiusU;
  const dv = (v - island.v) / island.radiusV;
  const angle = Math.atan2(dv, du);
  const wobble = 1 + 0.055 * Math.sin(angle * 5 + 1.3) + 0.03 * Math.sin(angle * 11);
  const main = (wobble - Math.hypot(du, dv)) * island.radiusV;
  const small = islet.radius - Math.hypot(u - islet.u, v - islet.v);
  // A horta fica plana e seca: a praia avança um pouco na frente dela.
  const garden = Math.min(3.2, (LAYOUT.garden.beach - gardenDistance(u, v)) * 2.5);
  return Math.max(main, small, garden);
}

/** Altura do terreno; o nível do mar é y = 0. */
export function terrainHeight(u: number, v: number): number {
  const d = shoreDistance(u, v);
  if (d <= 0) return Math.max(TERRAIN.minHeight, d * 0.5);
  // Inclinação não nula na linha d'água: evita uma costa serrilhada.
  const rise = Math.min(1, d / 3.2);
  const base = (1 - (1 - rise) ** 2) * TERRAIN.villageHeight;
  const hills = smooth(-23, -28, v) * smooth(1, 5, d) * (0.8 + 0.3 * Math.sin(u * 0.45));
  return base + hills;
}
