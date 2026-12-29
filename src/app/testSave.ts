import type { SaveData } from '../../shared/save';
import { INITIAL_SAVE } from '../config/game';

/** Vila rica para experimentar a produção sem horas de pesca. Usa um save separado. */
export const TEST_SAVE: SaveData = {
  ...INITIAL_SAVE,
  tutorial: 'done',
  player: { coins: 5000, gems: 5, totalXp: 3700 },
  discovered: { sardinha: 0.18, manjuba: 0.06, tainha: 2.1, corvina: 2.4, robalo: 4.8, linguado: 3.2 },
  inventory: { 'sardinha:normal': 8, 'tainha:boa': 8, 'corvina:normal': 6, 'robalo:excelente': 4 },
};
