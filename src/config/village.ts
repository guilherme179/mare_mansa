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
  porch: [-4, -4.6],
  west: [-7.5, -4.6],
  westLot: [-10, -4.8],
  restaurant: [-12.4, -8.4],
  farWest: [-16.4, -7.6],
  stallTurn: [3, -3.6],
  stall: [5.2, -3.8],
  east: [9.4, -2.4],
  tackle: [12.4, -2.2],
  farEast: [16.4, -7],
  yellow: [14.2, -10.6],
  mid: [0.2, -5],
  centro: [0.2, -8.4],
  north: [0.2, -12.2],
  fork: [-2, -15.4],
  cida: [-4.6, -13.4],
  northLot: [0, -18.2],
  northWest: [-7.4, -16.4],
  back: [6.6, -7],
  backLot: [7.2, -9.2],
  backTop: [7.2, -12.6],
  blue: [5.6, -14.8],
  northEast: [9.6, -16.6],
} as const satisfies Record<string, readonly [number, number]>;

export type NodeId = keyof typeof NODES;

export const EDGES: readonly (readonly [NodeId, NodeId])[] = [
  ['dock', 'cross'], ['cross', 'cabin'], ['cabin', 'porch'], ['porch', 'west'], ['west', 'westLot'],
  ['westLot', 'restaurant'], ['westLot', 'farWest'], ['cross', 'stallTurn'], ['stallTurn', 'stall'],
  ['stall', 'east'], ['east', 'tackle'], ['east', 'farEast'], ['farEast', 'yellow'],
  ['cross', 'mid'], ['mid', 'centro'], ['centro', 'north'], ['north', 'fork'], ['fork', 'northLot'],
  ['fork', 'northWest'], ['fork', 'cida'], ['stall', 'back'], ['back', 'backLot'], ['backLot', 'backTop'],
  ['backTop', 'blue'], ['backTop', 'northEast'], ['backTop', 'yellow'],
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
