import { describe, expect, it } from 'vitest';
import type { PlacedBuilding, SaveData } from '../shared/save';
import { TEST_SAVE } from '../src/app/testSave';
import { collectIncome, incomeState } from '../src/gameplay/income';
import { migrateSave } from '../src/services/migrate';

const HOUR = 3_600_000;
const placed = (buildingId: string): PlacedBuilding => ({ buildingId, lotId: 'norte', readyAt: HOUR, job: null });
const village = (buildingId: string): SaveData => ({ ...TEST_SAVE, buildings: [placed(buildingId)] });

describe('renda passiva', () => {
  it('só conta depois da obra e para no limite', () => {
    const save = village('cottage');
    expect(incomeState(save, placed('cottage'), 0)!.amount).toBe(0);
    expect(incomeState(save, placed('cottage'), 3 * HOUR)!.amount).toBe(80);
    expect(incomeState(save, placed('cottage'), 100 * HOUR)!.amount).toBe(160);
  });

  it('recolhe uma vez, sem XP, e volta a juntar', () => {
    const first = collectIncome(village('cottage'), 'norte', 3 * HOUR);
    expect(first.coins).toBe(80);
    expect(first.save.player).toMatchObject({ coins: TEST_SAVE.player.coins + 80, totalXp: TEST_SAVE.player.totalXp });
    expect(collectIncome(first.save, 'norte', 3 * HOUR).save).toBe(first.save);
    expect(collectIncome(first.save, 'norte', 4 * HOUR).coins).toBe(40);
    expect(migrateSave(JSON.parse(JSON.stringify(first.save)))!.buildings[0]!.collectedAt).toBe(3 * HOUR);
  });

  it('enfeites variados atraem turistas para a pousada; repetidos, não', () => {
    const perHour = (ids: string[]) => incomeState({ ...village('inn'), decorations: ids.map((id) => ({ id, u: 0, v: 0, rotation: 0 })) }, placed('inn'), 2 * HOUR)!.perHour;
    expect(perHour(['a', 'b'])).toBe(130);
    expect(perHour(['a', 'b', 'b', 'b'])).toBe(130);
    expect(perHour([...'abcdefghijklmn'])).toBe(290);
  });

  it('construção de produção não gera renda', () => {
    expect(incomeState(village('market'), placed('market'), 9 * HOUR)).toBeNull();
  });
});
