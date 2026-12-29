/** Estabelecimentos que já existem na vila e a malha de caminhos por onde se anda. */
export const PLACES = {
  tackle: { name: 'Loja de Pesca', u: 13.8, v: -2.8, rotation: -0.65 },
  restaurant: { name: 'Restaurante do Bento', u: -14.8, v: -11.4, rotation: 0.7 },
  cida: { name: 'Casa da Dona Cida', u: -5.2, v: -15.4, rotation: 0.35 },
  blueHouse: { name: 'Casa azul', u: 5.4, v: -16.8, rotation: -0.2 },
  yellowHouse: { name: 'Casa amarela', u: 15.2, v: -12.8, rotation: -0.6 },
} as const;

export type PlaceId = keyof typeof PLACES;

export const NODES = {
  dock: [1.5, 0.8],
  garden: [3.1, 0.1],
  cross: [0.8, -2],
  cabin: [-1.5, -4],
  porch: [-3.8, -3.6],
  west: [-7.3, -3.7],
  westLot: [-9.7, -4],
  westBend: [-11.7, -3.1],
  westTurn: [-13.8, -5.4],
  restaurant: [-12.4, -8.4],
  farWest: [-16.4, -7.6],
  stallTurn: [3, -3.6],
  stall: [5.3, -3.1],
  east: [9.1, -2.38],
  eastBend: [10.72, -1.752],
  tackle: [12.2, -1.8],
  farEast: [15.6, -6.6],
  yellow: [14.2, -10.6],
  mid: [0.2, -5],
  centro: [0.6, -8],
  side: [3.1, -9.2],
  behind: [2.6, -12.4],
  north: [0.2, -13],
  fork: [-1.8, -15],
  cida: [-4.2, -13],
  northLot: [0, -18.2],
  northWest: [-7.8, -13],
  back: [6.6, -7],
  backLot: [7.2, -8.6],
  backSide: [10.2, -9],
  backTop: [10.2, -12.6],
  blue: [5.6, -14.8],
  northEast: [9.6, -16.6],
} as const satisfies Record<string, readonly [number, number]>;

export type NodeId = keyof typeof NODES;

/** Trechos entre os pontos. Dão a volta nos terrenos: ninguém atravessa uma construção. */
export const EDGES: readonly (readonly [NodeId, NodeId])[] = [
  ['dock', 'cross'], ['cross', 'cabin'], ['cabin', 'porch'], ['porch', 'west'], ['west', 'westLot'],
  ['westLot', 'westBend'], ['westBend', 'westTurn'], ['westTurn', 'restaurant'], ['westTurn', 'farWest'], ['cross', 'stallTurn'], ['stallTurn', 'stall'],
  ['stall', 'east'], ['east', 'eastBend'], ['eastBend', 'tackle'], ['back', 'farEast'], ['farEast', 'yellow'],
  ['cross', 'mid'], ['mid', 'centro'], ['centro', 'side'], ['side', 'behind'], ['behind', 'north'], ['north', 'fork'], ['fork', 'northLot'],
  ['fork', 'cida'], ['cida', 'northWest'], ['side', 'backLot'], ['back', 'backLot'], ['backLot', 'backSide'],
  ['backSide', 'backTop'], ['backTop', 'blue'], ['backTop', 'northEast'], ['backSide', 'yellow'],
  ['dock', 'garden'],
];

/** Por onde cada morador começa. */
export const HOMES: Record<string, NodeId> = {
  cida: 'cida',
  bento: 'restaurant',
  nico: 'tackle',
  lia: 'cross',
  tonho: 'backLot',
  rosa: 'centro',
  zeca: 'porch',
};
