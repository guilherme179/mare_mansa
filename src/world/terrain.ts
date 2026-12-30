import { HILL } from '../config/areas';
import { LAYOUT, TERRAIN } from '../config/world';
import { toSegment, type Path, type Point } from './curves';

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

const ALL_PATHS: readonly Path[] = [...LAYOUT.paths, ...Object.values(LAYOUT.areaPaths).flat()];

/** Meia largura de uma trilha comum: a referência das folgas até o caminho. */
const TRAIL = 0.65;
const CELL = 4;
type Segment = readonly [a: Point, b: Point, half: number];

/** Pedaços de cada lista de caminhos, separados por quadra: a conta é feita dezenas de milhares de vezes. */
const grids = new WeakMap<readonly Path[], { all: Segment[]; cells: Map<number, Segment[]> }>();
const cellOf = (u: number, v: number): number => (Math.floor(u / CELL) + 512) * 1024 + Math.floor(v / CELL) + 512;

function gridOf(paths: readonly Path[]) {
  let grid = grids.get(paths);
  if (grid) return grid;
  grid = { all: paths.flatMap(({ points, half }) => points.slice(1).map((b, i): Segment => [points[i]!, b, half])), cells: new Map() };
  for (const segment of grid.all) {
    const [[au, av], [bu, bv], half] = segment;
    // Entra em toda quadra a que possa ser a mais próxima, até uma quadra de distância.
    const reach = CELL + half;
    for (let u = Math.floor((Math.min(au, bu) - reach) / CELL); u <= Math.floor((Math.max(au, bu) + reach) / CELL); u++) {
      for (let v = Math.floor((Math.min(av, bv) - reach) / CELL); v <= Math.floor((Math.max(av, bv) + reach) / CELL); v++) {
        const key = cellOf(u * CELL, v * CELL);
        const cell = grid.cells.get(key);
        if (cell) cell.push(segment);
        else grid.cells.set(key, [segment]);
      }
    }
  }
  grids.set(paths, grid);
  return grid;
}

/** Distância até a beira do caminho mais próximo: negativa em cima dele. */
export function roadEdge(u: number, v: number, paths: readonly Path[] = ALL_PATHS): number {
  const { all, cells } = gridOf(paths);
  const least = (segments: readonly Segment[]): number => segments.reduce((best, [a, b, half]) => Math.min(best, toSegment(u, v, a, b) - half), Infinity);
  const near = least(cells.get(cellOf(u, v)) ?? []);
  return near <= CELL ? near : least(all);
}

/** Se o ponto está a menos de `gap` (até uma quadra) da beira de algum caminho. Bem mais barato que medir a distância. */
export const nearRoad = (u: number, v: number, gap: number): boolean =>
  (gridOf(ALL_PATHS).cells.get(cellOf(u, v)) ?? []).some(([a, b, half]) => toSegment(u, v, a, b) - half < gap);

/** Distância até o meio de uma trilha comum; nas ruas mais largas, conta como se a beira fosse a mesma. Inclui os caminhos que ainda vão se abrir. */
export const distanceToPaths = (u: number, v: number, paths: readonly Path[] = ALL_PATHS): number => roadEdge(u, v, paths) + TRAIL;

/** Distância até a costa: positiva em terra, negativa no mar. */
export function shoreDistance(u: number, v: number): number {
  const { island, islet } = TERRAIN;
  const x = Math.abs(u - island.u) - island.halfU + island.corner;
  const y = Math.abs(v - island.v) - island.halfV + island.corner;
  const box = island.corner - Math.hypot(Math.max(x, 0), Math.max(y, 0)) - Math.min(Math.max(x, y), 0);
  // Praias e pontas: curvas largas, com um tremor pequeno por cima.
  const wobble = 1.5 * Math.sin(u * 0.13 + 0.9) * Math.cos(v * 0.11) + 0.9 * Math.sin(u * 0.29 + v * 0.23 + 2) + 0.35 * Math.sin(u * 0.71 - v * 0.6);
  // No porto a praia é reta: cais, barcos e horta contam com ela.
  const harbour = smooth(24, 14, Math.abs(u - 3)) * smooth(-14, -6, v);
  const main = box + wobble * (1 - harbour);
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
  const hills = smooth(-45, -50, v) * smooth(1, 5, d) * (0.8 + 0.3 * Math.sin(u * 0.3));
  const hill = smooth(HILL.base, HILL.top, Math.hypot(u - HILL.u, v - HILL.v)) * smooth(0.5, 4, d) * HILL.height;
  return base + hills + hill;
}
