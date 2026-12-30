import { SAVE_VERSION, type SaveData } from '../../shared/save';
import { GARDEN, KITCHEN } from './garden';

export const GAME_NAME = 'Maré Mansa';
export const SAVE_KEY = 'mare-mansa:save';

/** Estado de um jogador novo. Os valores são demonstrativos nesta etapa. */
export const INITIAL_SAVE: SaveData = {
  version: SAVE_VERSION,
  player: { coins: 250, gems: 5, totalXp: 40 },
  inventory: {},
  discovered: {},
  expedition: null,
  buildings: [],
  orders: [],
  orderSerial: 1,
  upgrades: {},
  decorations: [],
  claimedGoals: [],
  baits: {},
  activeBait: null,
  stats: { caught: 0, sold: 0, orders: 0, expeditions: 0, produced: 0, harvested: 0, cooked: 0 },
  garden: Array.from({ length: GARDEN.freePlots }, () => ({ cropId: null, plantedAt: 0, readyAt: 0 })),
  kitchen: { stoves: KITCHEN.freeStoves, jobs: [] },
  pantry: {},
  areas: {},
  roads: { level: 1, upgradedAt: 0 },
  friends: {},
  festivals: {},
  seas: [],
  sea: 'costa-rasa',
  seed: 0,
  casts: 0,
  line: null,
  tutorial: 'new',
};

export const TUTORIAL = {
  /** Aumento da barra verde até o primeiro peixe. */
  firstCatchBar: 0.1,
  gift: { bait: 'minhoca', quantity: 5 },
  /** Onde o Seu Nico espera enquanto ensina. */
  guide: { resident: 'nico', node: 'dock' },
} as const;
