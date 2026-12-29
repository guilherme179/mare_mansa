/**
 * Layout da vila no plano local: u cresce para a direita da tela,
 * v cresce em direção à câmera (o mar fica na frente).
 */
export const TERRAIN = {
  island: { u: 0, v: -8, radiusU: 18, radiusV: 11.5 },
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
  dock: { u: 1.5, startV: 0.8, length: 9, width: 2.4, deckHeight: 0.62 },
  boat: { u: 4.6, v: 7.4, rotation: 0.12 },
  lighthouse: { u: 13.6, v: 6 },
  /** Pesca ativa: vara na ponta do cais (x, y, z no plano) e boia na água (u, v). */
  fishing: { rodBase: [0.6, 0.7, 9.6], rodTip: [-0.7, 2, 9.2], bobber: [-2.6, 8.4] },
  /** Deslocamento do barco quando sai em expedição. */
  voyage: { du: 9, dv: 34, seconds: 6 },
  /** Pontos do caminho de terra. */
  paths: [
    [[1.5, 0.8], [0.8, -2], [-1.5, -4], [-4, -4.6]],
    [[0.8, -2], [3, -3.6], [5.2, -3.8]],
    [[0.8, -2], [0.2, -5], [0.2, -8.4]],
    [[5.2, -3.8], [9.4, -2.4]],
    [[5.2, -3.8], [6.6, -7], [7.2, -9.2]],
    [[-4, -4.6], [-7.5, -4.6], [-10, -4.8]],
  ],
  roundTrees: [[-14, -8.5], [-8.6, -11.8], [-3, -13.6], [12, -9], [13.6, -6], [-13.5, -3.5], [3.4, -15.2]],
  pines: [[-7, -13.5], [-4.8, -15.2], [6, -14], [8.6, -13.2], [-12, -11], [12.5, -11], [0, -16.5]],
  bushes: [[-8.6, -8.4], [-2.4, -9], [3.2, -8.8], [13, -2.6], [-11.6, -1.6], [14, -4.2], [3.8, -12.4]],
  rocks: [[-12.5, 0.6], [-11.4, 1.6], [12.8, -0.5], [8.6, 1.8], [-6, 3], [14, -8]],
  crates: [[3.2, -0.6], [4, -0.2], [3.6, -0.4]],
  barrels: [[-0.6, -0.4], [-1.3, 0], [-2.2, -6.8]],
  lanterns: [[0.1, -0.2], [2.9, -3], [-2.6, -4.6]],
  buoys: [[-3.5, 7.5], [9.5, 10], [-8, 6]],
  fishRack: { u: -9, v: -2.8, rotation: 0.4 },
  rowboat: { u: -3.8, v: 0.4, rotation: 0.9 },
  fence: { fromU: -10, toU: -2.5, v: -10.2 },
  /** Círculos [u, v, raio] onde não nascem grama nem flores. */
  clearings: [[0.2, -10.2, 2.4], [9.8, -4.2, 2.4], [-10.8, -6.4, 2.4], [7.2, -11, 2.4], [-5, -6.5, 3.3], [5.2, -5.5, 2], [-3.8, 0.4, 1.6], [-9, -2.8, 1.5], [3.6, -0.4, 0.9]],
  tufts: { count: 900, seed: 7 },
  flowers: { count: 220, seed: 21 },
} as const;
