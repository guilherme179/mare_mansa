import type { SaveData } from '../../shared/save';
import { TUTORIAL } from '../config/game';
import { BUILDINGS } from '../data/buildings';

export type TutorialStep = 'welcome' | 'fish' | 'sell' | 'build' | 'earn' | 'farewell';

const MARKET_COST = BUILDINGS.find((b) => b.id === 'market')!.cost;

/** O passo sai do próprio progresso: recarregar a página ou adiantar uma etapa não confunde o guia. */
export function tutorialStep(save: SaveData): TutorialStep | null {
  if (save.tutorial === 'done') return null;
  if (save.tutorial === 'new') return 'welcome';
  if (save.stats.caught === 0) return 'fish';
  if (save.stats.sold === 0) return 'sell';
  if (save.buildings.some((b) => b.buildingId === 'market')) return 'farewell';
  return save.player.coins < MARKET_COST ? 'earn' : 'build';
}

export const startTutorial = (save: SaveData): SaveData =>
  save.tutorial === 'new' ? { ...save, tutorial: 'active' } : save;

/** Encerra (ou pula) o tutorial. O presente vale nos dois casos, uma única vez. */
export function finishTutorial(save: SaveData): SaveData {
  if (save.tutorial === 'done') return save;
  const { bait, quantity } = TUTORIAL.gift;
  return {
    ...save,
    tutorial: 'done',
    baits: { ...save.baits, [bait]: (save.baits[bait] ?? 0) + quantity },
    activeBait: save.activeBait ?? bait,
  };
}

/** Barra maior até a primeira captura, para ninguém desistir no primeiro peixe. */
export const tutorialBarBonus = (save: SaveData): number =>
  save.tutorial === 'active' && save.stats.caught === 0 ? TUTORIAL.firstCatchBar : 0;
