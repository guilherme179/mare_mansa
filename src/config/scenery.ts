import type { AreaId } from './areas';

type Circle = readonly [u: number, v: number, radius: number];

/** Cenário fixo de cada área depois de aberta. */
export interface AreaScenery {
  /** Círculos [u, v, raio] onde não cabe enfeite. */
  blocks: readonly Circle[];
  /** A atração da área: barco encalhado, árvore gigante ou luneta. */
  hero: readonly [u: number, v: number];
  trees: readonly (readonly [u: number, v: number, model: 'tree' | 'goldTree' | 'pinkTree' | 'pine' | 'palm', rotation: number, size: number])[];
  rocks: readonly (readonly [u: number, v: number, rotation: number, size: number])[];
  /** Pilhas de lenha, só durante a limpeza. */
  logs: readonly (readonly [u: number, v: number, rotation: number])[];
}

type Tree = AreaScenery['trees'][number];
type Rock = AreaScenery['rocks'][number];

/** Troncos e pedras também ocupam o chão. */
const scenery = (hero: readonly [number, number], blocks: readonly Circle[], trees: readonly Tree[], rocks: readonly Rock[], logs: AreaScenery['logs']): AreaScenery => ({
  hero, trees, rocks, logs,
  blocks: [...blocks, ...trees.map(([u, v, kind]): Circle => [u, v, kind === 'pine' ? 0.95 : 0.45]), ...rocks.map(([u, v, , size]): Circle => [u, v, 1.15 * size])],
});

export const SCENERY: Record<AreaId, AreaScenery> = {
  enseada: scenery([-43.6, -0.9], [[-43.6, -0.9, 2.3], [-36.4, -1.2, 1.3]], [
    [-37.8, -1.2, 'palm', 2.8, 0.94], [-35, -1.2, 'palm', 0.3, 1.06], [-48, -6.2, 'palm', 3.4, 1], [-51, -11, 'palm', 2.6, 1.12], [-51.4, -21.5, 'palm', 1.2, 1.05],
    [-35.8, -17.8, 'palm', 0.5, 1.05], [-37.2, -25.4, 'palm', 2, 1.15], [-48.4, -28.4, 'palm', 4, 1.1], [-40.6, -31.6, 'goldTree', 1, 1.1], [-35.6, -36.4, 'tree', 0.4, 1.1],
    [-46, -37, 'palm', 5, 1.1], [-39.4, -43.4, 'tree', 2, 1.05], [-49.6, -34, 'palm', 0.9, 1],
  ], [[-47.4, -9.4, 0.4, 0.7], [-36.2, -30.2, 2.4, 0.8]], [[-36, -7.2, 0.5], [-43.8, -13, 1.2], [-41, -20.4, 0.3]]),
  bosque: scenery([-6.4, -45], [[-6.4, -45, 1.7], [6.6, -44.8, 2.4]], [
    [-24.6, -40.8, 'tree', 0.4, 1.05], [-29, -44.6, 'pinkTree', 2, 1.05], [-23.4, -48.4, 'goldTree', 4, 1.05], [-12, -49, 'pinkTree', 1, 0.95], [0.2, -48.6, 'tree', 3, 1.1],
    [12.2, -48.8, 'goldTree', 1.4, 1], [23.6, -47.8, 'pinkTree', 5, 1.05], [29, -43.4, 'tree', 2.2, 1.1], [25, -39.4, 'pinkTree', 0.8, 0.95],
  ], [], [[3.2, -37.8, 0.7], [-4.6, -41.6, 1.5], [12.4, -41, 0.2]]),
  mirante: scenery([47, -18.7], [[47, -18.7, 1.6], [44.7, -18.8, 0.7]], [
    [35.4, -17.4, 'pine', 0, 1.05], [37.6, -28.6, 'pine', 1, 1.2], [50.4, -27.4, 'pine', 2, 0.95], [35.6, -23.4, 'pine', 3, 0.85], [46.8, -33.4, 'pine', 0.6, 1.15],
    [36.6, -36.4, 'pine', 2.2, 1.1], [43.4, -39.6, 'goldTree', 3, 1.05], [49.2, -38.4, 'pine', 4, 1], [50, -11.8, 'pine', 5, 1.05], [47, -4.4, 'tree', 1, 1],
  ], [[37.6, -20, 0.5, 0.9], [46.2, -9.4, 2, 0.8], [36.8, -32, 4, 0.7]], [[35, -7.2, 0.4], [43.8, -10.6, 1.3], [38, -14.6, 0.6]]),
};

/** Rede da enseada: `half` é a distância do meio até cada coqueiro. */
export const HAMMOCK = { u: -36.4, v: -1.2, rotation: 0.05, half: 1.35 } as const;

/** Laguinho do bosque. */
export const POND = { u: 6.6, v: -44.8, radiusU: 1.95, radiusV: 1.62 } as const;
