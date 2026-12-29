import { describe, expect, it } from 'vitest';
import { INITIAL_SAVE, TUTORIAL } from '../src/config/game';
import { TEST_SAVE } from '../src/app/testSave';
import { finishTutorial, startTutorial, tutorialBarBonus, tutorialStep } from '../src/gameplay/tutorial';
import { migrateSave } from '../src/services/migrate';

const started = startTutorial(INITIAL_SAVE);
const stats = (caught: number, sold: number) => ({ ...INITIAL_SAVE.stats, caught, sold });
const market = { buildingId: 'market', lotId: 'centro', readyAt: 0, job: null };

describe('tutorial', () => {
  it('segue o progresso do jogador', () => {
    expect(tutorialStep(INITIAL_SAVE)).toBe('welcome');
    expect(tutorialStep(started)).toBe('fish');
    expect(tutorialStep({ ...started, stats: stats(1, 0) })).toBe('sell');
    const sold = { ...started, stats: stats(1, 1) };
    expect(tutorialStep(sold)).toBe('build');
    expect(tutorialStep({ ...sold, player: { ...sold.player, coins: 10 } })).toBe('earn');
    expect(tutorialStep({ ...sold, buildings: [{ ...market, buildingId: 'warehouse' }] })).toBe('build');
    expect(tutorialStep({ ...sold, buildings: [market] })).toBe('farewell');
  });

  it('entrega o presente uma única vez, mesmo para quem pula', () => {
    const done = finishTutorial(INITIAL_SAVE);
    expect(tutorialStep(done)).toBeNull();
    expect(done.baits).toEqual({ [TUTORIAL.gift.bait]: TUTORIAL.gift.quantity });
    expect(done.activeBait).toBe(TUTORIAL.gift.bait);
    expect(finishTutorial(done)).toBe(done);
    expect(finishTutorial({ ...INITIAL_SAVE, baits: { camarao: 2 }, activeBait: 'camarao' }).activeBait).toBe('camarao');
  });

  it('a barra só ajuda até o primeiro peixe', () => {
    expect(tutorialBarBonus(started)).toBeGreaterThan(0);
    expect(tutorialBarBonus({ ...started, stats: stats(1, 0) })).toBe(0);
    expect(tutorialBarBonus(finishTutorial(started))).toBe(0);
  });

  it('quem já jogava não vê o tutorial, e o andamento sobrevive ao save', () => {
    const v5 = (save: object) => {
      const { tutorial: _, ...old } = JSON.parse(JSON.stringify(save));
      return { ...old, version: 5 };
    };
    expect(migrateSave(v5(TEST_SAVE))!.tutorial).toBe('done');
    expect(migrateSave(v5({ ...INITIAL_SAVE, stats: stats(1, 0) }))!.tutorial).toBe('done');
    expect(migrateSave(v5(INITIAL_SAVE))!.tutorial).toBe('new');
    expect(migrateSave(JSON.parse(JSON.stringify(started)))!.tutorial).toBe('active');
  });
});
