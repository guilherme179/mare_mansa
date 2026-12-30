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

export const SCENERY: Record<AreaId, AreaScenery> = {
  enseada: {
    blocks: [[-37.5, -2.7, 2.3], [-29.6, -4.7, 1.3], [-31, -4.7, 0.4], [-28.2, -4.7, 0.4], [-42.9, -6.3, 0.4], [-44.2, -11.5, 0.4], [-27.6, -14.6, 0.4], [-34.6, -15.6, 0.4], [-42.6, -12.6, 0.8]],
    hero: [-37.5, -2.7],
    trees: [[-42.9, -6.3, 'palm', 3.4, 1], [-44.2, -11.5, 'palm', 2.6, 1.12], [-27.6, -14.6, 'palm', 0.5, 1.05], [-34.6, -15.6, 'palm', 2, 1.15], [-31, -4.7, 'palm', 2.8, 0.94], [-28.2, -4.7, 'palm', 0.3, 1.06]],
    rocks: [[-42.6, -12.6, 0.4, 0.7]],
    logs: [[-28.2, -10.4, 0.5], [-34.6, -9.6, 1.2], [-40.6, -7, 0.3]],
  },
  bosque: {
    blocks: [[-9.4, -35.6, 1.7], [10.2, -38.8, 2.4], [-6.4, -42.6, 0.4], [11.6, -32.9, 0.4], [1.6, -43.6, 0.4], [-4.2, -31, 0.4]],
    hero: [-9.4, -35.6],
    trees: [[-6.4, -42.6, 'tree', 0.4, 1.05], [11.6, -32.9, 'pinkTree', 2, 0.95], [1.6, -43.6, 'goldTree', 4, 1.05], [-4.2, -31, 'pinkTree', 1, 0.95]],
    rocks: [],
    logs: [[4.4, -31.4, 0.7], [-1.6, -32, 1.5], [6, -33, 0.2]],
  },
  mirante: {
    blocks: [[42.5, -10.7, 1.6], [40.2, -10.8, 0.7], [27.4, -16.4, 0.9], [33.2, -18.4, 1.05], [44.4, -16.4, 0.8], [35, -17.4, 0.7], [34.4, -13.6, 1], [28.6, -17.2, 0.7], [37.4, -6, 0.9]],
    hero: [42.5, -10.7],
    trees: [[27.4, -16.4, 'pine', 0, 1.05], [33.2, -18.4, 'pine', 1, 1.2], [44.4, -16.4, 'pine', 2, 0.95], [35, -17.4, 'pine', 3, 0.85]],
    rocks: [[34.4, -13.6, 0.5, 0.9], [28.6, -17.2, 2, 0.6], [37.4, -6, 4, 0.8]],
    logs: [[27.6, -9.6, 0.4], [32, -10, 1.3], [37.4, -8.6, 0.6]],
  },
};

/** Rede da enseada: `half` é a distância do meio até cada coqueiro. */
export const HAMMOCK = { u: -29.6, v: -4.7, rotation: 0.05, half: 1.35 } as const;

/** Laguinho do bosque. */
export const POND = { u: 10.2, v: -38.8, radiusU: 1.95, radiusV: 1.62 } as const;
