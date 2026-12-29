import type { AreaId } from './areas';

/** Cenário fixo de cada área depois de aberta. `blocks` são círculos [u, v, raio] onde não cabe enfeite. */
export interface AreaScenery {
  blocks: readonly (readonly [number, number, number])[];
}

export const SCENERY: Record<AreaId, AreaScenery> = {
  // Barco antigo na areia e coqueiros.
  enseada: { blocks: [[-37.5, -2.6, 2.2], [-28.4, -4.6, 0.4], [-43.6, -6.4, 0.4], [-44.2, -11.5, 0.4], [-27.6, -14.6, 0.4]] },
  // Árvore gigante, laguinho e árvores em volta.
  bosque: { blocks: [[-9.4, -35.6, 1.7], [9.6, -39.4, 2.4], [-6.4, -42.8, 0.5], [12.4, -33.4, 0.5], [2, -44, 0.5]] },
  // Luneta na beira do morro e pinheiros.
  mirante: { blocks: [[43.4, -11.2, 1.2], [27.4, -16.4, 0.5], [33.2, -18.6, 0.5], [44, -17, 0.5]] },
};
