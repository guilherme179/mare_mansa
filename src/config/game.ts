import { SAVE_VERSION, type SaveData } from '../../shared/save';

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
  stats: { caught: 0, sold: 0, orders: 0, expeditions: 0, produced: 0 },
};
