import type { AreaId } from './areas';
import { toSegment, type Path, type Point } from '../world/curves';
import { AREA_PATHS, PLACES, PLAZA, ROAD_HALF, ROAD_PATHS } from './village';

/** Terreno para construir; com `area`, só existe depois que ela é aberta. */
export interface Lot {
  id: string;
  u: number;
  v: number;
  rotation: number;
  area?: AreaId;
}

const LOTS: readonly Lot[] = [
  { id: 'centro', u: -5.4, v: -21.6, rotation: 0.15 },
  { id: 'leste', u: 16.6, v: -10.4, rotation: -0.25 },
  { id: 'oeste', u: -15.8, v: -10.6, rotation: 0.25 },
  { id: 'fundos', u: 7.6, v: -22.4, rotation: -0.12 },
  { id: 'noroeste', u: -24.4, v: -21.6, rotation: 0.3 },
  { id: 'norte', u: -8.2, v: -34, rotation: 0.12 },
  { id: 'nordeste', u: 10, v: -33.4, rotation: -0.12 },
  { id: 'ponta-oeste', u: -19.4, v: -33.4, rotation: 0.22 },
  { id: 'ponta-leste', u: 25.6, v: -21.8, rotation: -0.3 },
  { id: 'enseada-1', u: -36.8, v: -11.4, rotation: 0.3, area: 'enseada' },
  { id: 'enseada-2', u: -47.4, v: -18, rotation: 0.3, area: 'enseada' },
  { id: 'bosque-1', u: -16.6, v: -44, rotation: 0.15, area: 'bosque' },
  { id: 'bosque-2', u: 17, v: -44, rotation: -0.15, area: 'bosque' },
  { id: 'mirante-1', u: 36.8, v: -10.6, rotation: -0.3, area: 'mirante' },
  { id: 'mirante-2', u: 43.4, v: -22.4, rotation: 0, area: 'mirante' },
];

const CABIN = { u: -6.8, v: -10, rotation: 0.3 } as const;
const STALL = { u: 8.4, v: -8.8, rotation: -0.2 } as const;

/** Entrada de terra da porta até a rua mais próxima. */
function doorPath({ u, v, rotation }: { u: number; v: number; rotation: number }, roads: readonly Path[]): Path {
  const door: Point = [u + Math.sin(rotation) * 1.9, v + Math.cos(rotation) * 1.9];
  let best: Point = door;
  let least = Infinity;
  for (const { points } of roads) {
    for (const point of points) {
      // Sempre pela frente: a rua dos fundos é da outra fileira.
      if (point[1] < door[1]) continue;
      const distance = toSegment(...door, point, point);
      if (distance < least) [least, best] = [distance, point];
    }
  }
  return { points: [door, best], half: ROAD_HALF.door };
}

/** Chão de terra batida embaixo de cada construção: mostra onde dá para construir. */
const yard = ({ u, v }: { u: number; v: number }, half = 1.95): Path => ({ points: [[u - 0.45, v + 0.35], [u + 0.45, v + 0.35]], half });

const withDoors = (id: AreaId): readonly Path[] => [...AREA_PATHS[id], ...LOTS.filter((l) => l.area === id).flatMap((l) => [doorPath(l, AREA_PATHS[id]), yard(l)])];

/**
 * Layout da vila no plano local: u cresce para a direita da tela,
 * v cresce em direção à câmera (o mar fica na frente).
 */
export const TERRAIN = {
  /** Uma terra só, larga e de cantos bem redondos. */
  island: { u: 0, v: -25.5, halfU: 55, halfV: 28.5, corner: 20 },
  islet: { u: 20.6, v: 8.2, radius: 2.3 },
  villageHeight: 0.6,
  minHeight: -2.6,
  /** Metade do lado da região coberta pelo mapa de alturas da água. */
  extent: 66,
} as const;

export const LAYOUT = {
  cabin: CABIN,
  lots: LOTS,
  stall: STALL,
  /** Horta de canteiros, com um pouco de areia firme em volta (`beach`). */
  garden: { u: 10.4, v: 0.3, rotation: -0.06, width: 6, depth: 4.8, columns: 4, rows: 3, pitch: [1.35, 1.4], beach: 1.3 },
  dock: { u: 1.5, startV: 0.8, length: 9, width: 2.4, deckHeight: 0.62 },
  boat: { u: 4.6, v: 7.4, rotation: 0.12 },
  lighthouse: { u: 20.6, v: 8.2 },
  /** Onde o Barco da Festa atraca, com a proa entre as duas boias, e por onde ele vai para o mar aberto. */
  festivalBoat: { u: -4.5, v: 5.45, rotation: -0.775, route: [[-6.25, 7.24], [-8.2, 9.4], [-11, 14], [-12.5, 24], [-12, 48]], seconds: 9 },
  /** Pesca ativa: de pé na ponta do cais, com a praia à direita (ver `FishingSpot`). */
  fishing: { eye: [0.35, 2.75, 10.6], heading: -1.68, reach: [4.4, 6.6], stand: [0.85, 0.62, 9.35] },
  /** Deslocamento do barco quando sai em expedição. */
  voyage: { du: 9, dv: 34, seconds: 6 },
  /** Ruas da vila, com o largo do cais e a entrada até cada porta. */
  paths: [...ROAD_PATHS, PLAZA, ...[...LOTS.filter((l) => !l.area), ...Object.values(PLACES), CABIN, STALL].flatMap((h) => [doorPath(h, ROAD_PATHS), yard(h, h === CABIN ? 2.6 : undefined)])] as readonly Path[],
  /** Trilhas de cada área, que só aparecem depois de aberta. */
  areaPaths: { enseada: withDoors('enseada'), bosque: withDoors('bosque'), mirante: withDoors('mirante') } as Record<AreaId, readonly Path[]>,
  roundTrees: [
    [-11.4, -10.8], [-12.2, -13.4], [-31, -13], [12, -11.2], [12.6, -14], [-9.8, -20.6], [-10.2, -25.2], [21.4, -25], [-13.8, -33.4],
    [4.2, -25.4], [14.8, -34], [25.6, -33.4], [-25.4, -33.6], [31.2, -12.4], [-3.4, -32.8], [5.4, -13.2], [-2.4, -13.6], [-19.4, -20.6], [12.4, -21.2],
  ],
  pines: [[-31.4, -29], [-29.6, -33.4], [-23.6, -35], [-12.6, -35.2], [6.5, -35.2], [15.8, -35.4], [29.4, -33.6], [31.4, -28.4], [24.2, -35.2], [-27.4, -24.8], [28.4, -25.2], [-31.4, -17.2], [31.4, -17.6]],
  bushes: [[-11, -8], [12.6, -8], [-24, -7.6], [19.2, -13.2], [-18.2, -13.6], [-8.6, -19], [4.6, -20.2], [21.6, -19.6], [-14.8, -25.6], [17.6, -25], [-24.2, -31.4], [5.6, -31.4], [-20.4, -0.8], [26.4, -0.8], [-2.8, -25], [11.8, -25]],
  rocks: [[-29.4, 0.6], [-28, 1.4], [27.6, 1.2], [29, 0.4], [-12, 1.9], [30.8, -27.8]],
  crates: [[4.3, 0.75], [5, 0.95], [4.62, 0.85]],
  barrels: [[-0.9, -0.8], [-1.6, -0.4], [-3.4, -8.6]],
  lanterns: [[-0.6, 0.4], [3.6, 0.4], [-3.4, -6.4]],
  buoys: [[-3.5, 7.5], [9.5, 10], [-8, 6]],
  fishRack: { u: -11, v: -1.2, rotation: 0.2 },
  rowboat: { u: -5, v: 0.6, rotation: 0.9 },
  fence: { fromU: -10.4, toU: -3.6, v: -13.8 },
  /** Círculos [u, v, raio] onde não nascem grama nem flores: embaixo de casas e terrenos. */
  clearings: [
    ...[...LOTS, ...Object.values(PLACES)].map(({ u, v }) => [u, v, 2.4]),
    [CABIN.u, CABIN.v, 3.3], [STALL.u, STALL.v, 2], [-5, 0.6, 1.6], [-11, -1.2, 1.5], [4.62, 0.85, 0.9],
  ] as unknown as readonly (readonly [number, number, number])[],
  tufts: { count: 3000, seed: 7 },
  flowers: { count: 760, seed: 21 },
} as const;
