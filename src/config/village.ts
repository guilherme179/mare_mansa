import { smoothStretches, type Path, type Point } from '../world/curves';
import type { AreaId } from './areas';

/**
 * Planta da vila: três fileiras de construções, com uma rua na frente de cada uma. As transversais ligam
 * as ruas, e a avenida do meio leva do cais ao bosque.
 */

/** Estabelecimentos que já existem na vila. */
export const PLACES = {
  tackle: { name: 'Loja de Pesca', u: 27, v: -9.6, rotation: -0.4 },
  restaurant: { name: 'Restaurante do Bento', u: -27, v: -10, rotation: 0.4 },
  cida: { name: 'Casa da Dona Cida', u: -14.4, v: -22.4, rotation: 0.25 },
  blueHouse: { name: 'Casa azul', u: 20.4, v: -34, rotation: -0.2 },
  yellowHouse: { name: 'Casa amarela', u: 17.4, v: -21.4, rotation: -0.25 },
} as const;

export type PlaceId = keyof typeof PLACES;

export const NODES = {
  dock: [1.5, 0.6],
  garden: [6.1, -0.8],
  // Rua do Porto, de portão a portão.
  westGate: [-31, -5],
  westEnd: [-26.6, -4.3],
  westTurn: [-21, -4.6],
  west: [-15.4, -5.7],
  porch: [-7, -4.9],
  cross: [1.5, -4.4],
  stall: [8.8, -4.9],
  east: [16, -5.3],
  eastTurn: [22, -4.5],
  tackle: [26.8, -4.4],
  eastGate: [31, -5.1],
  // Avenida do cais ao bosque.
  avenue: [2.5, -10.6],
  mid: [1.2, -16.8],
  centro: [0.5, -22.6],
  top: [1.7, -28.6],
  northGate: [1.2, -34.8],
  // Transversais.
  westSide: [-21.4, -10.6],
  eastSide: [22.8, -10.6],
  // O anel: Rua de Cima, as duas curvas e Rua do Bosque.
  upWest: [-26.8, -15.8],
  upWestTurn: [-20.6, -16.2],
  cida: [-13.6, -17.4],
  upMid: [-5.8, -16.2],
  upEast: [8.4, -17.4],
  upEastTurn: [15.4, -16],
  yellow: [22.2, -16.4],
  upFar: [27.6, -16.6],
  ringEast: [30.4, -22.2],
  backFar: [26.8, -28],
  blue: [20.2, -29.2],
  backEast: [10, -28.2],
  back: [-7.6, -29.2],
  backWestTurn: [-18.6, -28.2],
  backWest: [-26.4, -28.4],
  ringWest: [-30.2, -22],
  // Trilhas das áreas novas.
  cove: [-37.4, -5],
  coveBend: [-41.6, -9.4],
  coveMid: [-41, -16.4],
  coveEnd: [-44.6, -23.4],
  glade: [0.4, -39.8],
  gladeWest: [-8.6, -38.6],
  gladeWestEnd: [-17.8, -40.4],
  gladeEast: [9.4, -40.6],
  gladeEastEnd: [18.2, -39.2],
  hillFoot: [37.2, -5.4],
  hillBend: [42, -8.8],
  hillPath: [40.6, -13.6],
  hillTop: [43.1, -18],
} as const satisfies Record<string, Point>;

export type NodeId = keyof typeof NODES;

/** Metade da largura de cada tipo de caminho. */
export const ROAD_HALF = { main: 1.2, street: 0.95, lane: 0.8, trail: 0.7, door: 0.5 } as const;

interface Road {
  nodes: readonly NodeId[];
  half: number;
}

const ROADS: readonly Road[] = [
  { half: ROAD_HALF.main, nodes: ['westGate', 'westEnd', 'westTurn', 'west', 'porch', 'cross', 'stall', 'east', 'eastTurn', 'tackle', 'eastGate'] },
  { half: ROAD_HALF.main, nodes: ['dock', 'cross', 'avenue', 'mid', 'centro', 'top', 'northGate'] },
  {
    half: ROAD_HALF.street,
    nodes: [
      'mid', 'upEast', 'upEastTurn', 'yellow', 'upFar', 'ringEast', 'backFar', 'blue', 'backEast', 'top',
      'back', 'backWestTurn', 'backWest', 'ringWest', 'upWest', 'upWestTurn', 'cida', 'upMid', 'mid',
    ],
  },
  { half: ROAD_HALF.lane, nodes: ['westTurn', 'westSide', 'upWestTurn'] },
  { half: ROAD_HALF.lane, nodes: ['eastTurn', 'eastSide', 'yellow'] },
  { half: ROAD_HALF.trail, nodes: ['cross', 'garden'] },
];

const AREA_ROADS: Record<AreaId, readonly Road[]> = {
  enseada: [{ half: ROAD_HALF.trail, nodes: ['westGate', 'cove', 'coveBend', 'coveMid', 'coveEnd'] }],
  bosque: [
    { half: ROAD_HALF.trail, nodes: ['northGate', 'glade'] },
    { half: ROAD_HALF.trail, nodes: ['gladeWestEnd', 'gladeWest', 'glade', 'gladeEast', 'gladeEastEnd'] },
  ],
  mirante: [{ half: ROAD_HALF.trail, nodes: ['eastGate', 'hillFoot', 'hillBend', 'hillPath', 'hillTop'] }],
};

type Edge = readonly [NodeId, NodeId];
const edgesOf = (roads: readonly Road[]): Edge[] => roads.flatMap(({ nodes }) => nodes.slice(1).map((to, i): Edge => [nodes[i]!, to]));

/** Trechos por onde os moradores andam. Dão a volta nos terrenos: ninguém atravessa uma construção. */
export const EDGES: readonly Edge[] = edgesOf(ROADS);

/** Trechos que só existem com a área aberta. */
export const AREA_EDGES: Record<AreaId, readonly Edge[]> = {
  enseada: edgesOf(AREA_ROADS.enseada),
  bosque: edgesOf(AREA_ROADS.bosque),
  mirante: edgesOf(AREA_ROADS.mirante),
};

const WALKS = new Map<string, readonly Point[]>();

const pathsOf = (roads: readonly Road[]): Path[] =>
  roads.map(({ nodes, half }) => {
    const stretches = smoothStretches(nodes.map((n) => NODES[n]));
    stretches.forEach((points, i) => {
      WALKS.set(`${nodes[i]} ${nodes[i + 1]}`, points);
      WALKS.set(`${nodes[i + 1]} ${nodes[i]}`, [...points].reverse());
    });
    return { points: stretches.flatMap((s, i) => (i ? s.slice(1) : s)), half };
  });

/** Desenho das ruas, já em curva. */
export const ROAD_PATHS: readonly Path[] = pathsOf(ROADS);
export const AREA_PATHS: Record<AreaId, readonly Path[]> = { enseada: pathsOf(AREA_ROADS.enseada), bosque: pathsOf(AREA_ROADS.bosque), mirante: pathsOf(AREA_ROADS.mirante) };

/** A curva entre dois pontos vizinhos, na ordem de quem anda. */
export const walk = (from: NodeId, to: NodeId): readonly Point[] => WALKS.get(`${from} ${to}`) ?? [NODES[from], NODES[to]];

/** Largo onde a avenida cruza a Rua do Porto. */
export const PLAZA: Path = { points: [[1.5, -4.4], [1.5, -4.4]], half: 2.7 };

/** Por onde cada morador começa. */
export const HOMES: Record<string, NodeId> = {
  cida: 'cida',
  bento: 'westEnd',
  nico: 'tackle',
  lia: 'cross',
  tonho: 'backEast',
  rosa: 'centro',
  zeca: 'porch',
};
