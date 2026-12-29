import { EDGES, NODES } from './village';

/**
 * Layout da vila no plano local: u cresce para a direita da tela,
 * v cresce em direção à câmera (o mar fica na frente).
 */
export const TERRAIN = {
  island: { u: 0, v: -12.5, radiusU: 25, radiusV: 16 },
  islet: { u: 13.6, v: 6, radius: 2.3 },
  villageHeight: 0.6,
  minHeight: -2.6,
  /** Metade do lado da região coberta pelo mapa de alturas da água. */
  extent: 40,
} as const;

export const LAYOUT = {
  cabin: { u: -5, v: -6.5, rotation: 0.55 },
  /** Terrenos predefinidos para construir. */
  lots: [
    { id: 'centro', u: 0.2, v: -10.2, rotation: 0.35 },
    { id: 'leste', u: 9.8, v: -4.2, rotation: -0.55 },
    { id: 'oeste', u: -10.8, v: -6.4, rotation: 0.75 },
    { id: 'fundos', u: 7.2, v: -11, rotation: -0.25 },
    { id: 'noroeste', u: -9, v: -17, rotation: 0.5 },
    { id: 'norte', u: 0, v: -20, rotation: 0.15 },
    { id: 'nordeste', u: 11, v: -18, rotation: -0.45 },
    { id: 'ponta-oeste', u: -18, v: -8.5, rotation: 0.8 },
    { id: 'ponta-leste', u: 18, v: -8, rotation: -0.8 },
  ],
  /** Lugar fixo de cada enfeite. */
  decorations: {
    flowerbed: { u: -1.9, v: -2.4, rotation: 0.3 },
    bench: { u: 2.9, v: -7.4, rotation: -0.6 },
    flag: { u: -13, v: -0.9, rotation: 0.4 },
    umbrella: { u: -7.4, v: 0.8, rotation: 0.2 },
    garland: { u: 2.6, v: -1.9, rotation: 0.75 },
    palm: { u: 10.7, v: -0.8, rotation: 0 },
    well: { u: -4, v: -11.8, rotation: 0.2 },
    statue: { u: 3.4, v: -14, rotation: -0.2 },
  },
  stall: { u: 5.2, v: -5.5, rotation: -0.45 },
  /** Horta de canteiros, com um pouco de areia firme em volta (`beach`). */
  garden: { u: 6.75, v: 0.45, rotation: -0.12, width: 6, depth: 4.8, columns: 4, rows: 3, pitch: [1.35, 1.4], beach: 1.3 },
  dock: { u: 1.5, startV: 0.8, length: 9, width: 2.4, deckHeight: 0.62 },
  boat: { u: 4.6, v: 7.4, rotation: 0.12 },
  lighthouse: { u: 13.6, v: 6 },
  /** Pesca ativa: vara na ponta do cais (x, y, z no plano) e boia na água (u, v). */
  fishing: { rodBase: [0.6, 0.7, 9.6], rodTip: [-0.7, 2, 9.2], bobber: [-2.6, 8.4] },
  /** Deslocamento do barco quando sai em expedição. */
  voyage: { du: 9, dv: 34, seconds: 6 },
  /** Caminhos de terra, derivados da malha por onde os moradores andam. */
  paths: EDGES.map(([from, to]) => [NODES[from], NODES[to]]),
  roundTrees: [[-16.5, -13.5], [-9, -11.8], [-2.8, -10.8], [11.8, -12.2], [17.8, -3.2], [-14.5, -3], [4, -23.5], [-20, -15], [21, -13], [-5.5, -23]],
  pines: [[-13, -20.5], [-8.5, -23.5], [-2.5, -25.5], [7.5, -23.5], [13, -22.5], [16.5, -18], [-17, -18], [2, -26], [19.5, -16], [-22, -11.5], [6, -25.8]],
  bushes: [[-8.6, -8.4], [-2.4, -9], [12.6, -8.2], [15.6, -2.4], [-13, -0.6], [-17.4, -10.6], [2, -16], [13.4, -15.6], [-7.8, -20]],
  rocks: [[-18.6, -1], [-17.4, 0], [17.6, -0.4], [11.4, 1.7], [-6, 3], [23, -8]],
  crates: [[2.7, -1.15], [3.4, -1.45], [3.05, -1.3]],
  barrels: [[-0.6, -0.4], [-1.3, 0], [-2.2, -6.8]],
  lanterns: [[0.1, -0.2], [2.9, -3], [-2.6, -4.6]],
  buoys: [[-3.5, 7.5], [9.5, 10], [-8, 6]],
  fishRack: { u: -9, v: -2.8, rotation: 0.4 },
  rowboat: { u: -3.8, v: 0.4, rotation: 0.9 },
  fence: { fromU: -10, toU: -2.5, v: -10.2 },
  /** Círculos [u, v, raio] onde não nascem grama nem flores. */
  clearings: [[13.8, -2.8, 2.6], [-14.8, -11.4, 3.2], [-5.2, -15.4, 2.6], [5.4, -16.8, 2.6], [15.2, -12.8, 2.6], [-9, -17, 2.4], [0, -20, 2.4], [11, -18, 2.4], [-18, -8.5, 2.4], [18, -8, 2.4], [0.2, -10.2, 2.4], [9.8, -4.2, 2.4], [-10.8, -6.4, 2.4], [7.2, -11, 2.4], [-5, -6.5, 3.3], [5.2, -5.5, 2], [-3.8, 0.4, 1.6], [-9, -2.8, 1.5], [3.05, -1.3, 0.8]],
  tufts: { count: 1700, seed: 7 },
  flowers: { count: 420, seed: 21 },
} as const;
