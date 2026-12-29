import { describe, expect, it } from 'vitest';
import type { PlacedBuilding, SaveData } from '../shared/save';
import { lotViews } from '../src/app/lotViews';
import { soundForChange } from '../src/app/soundEvents';
import { TEST_SAVE } from '../src/app/testSave';
import { BATCH_SIZES, COOK_TIME, EXTRA_INCOME_HOURS, INCOME_FACTOR, MAX_BUILDING_LEVEL, ORDER_SLOTS, RENOVATIONS, RENOVATION_SECONDS, WAREHOUSE_CAPACITY } from '../src/config/buildingLevels';
import { BUILDINGS, type BuildingId } from '../src/data/buildings';
import { LEVEL_THRESHOLDS } from '../src/data/levels';
import { storageCapacity } from '../src/gameplay/construction';
import { incomeState } from '../src/gameplay/income';
import { cook } from '../src/gameplay/kitchen';
import { ensureOrders } from '../src/gameplay/orders';
import { startJob } from '../src/gameplay/production';
import { buildingLevel, levelOf, nextRenovation, renovate, renovationCount } from '../src/gameplay/renovation';
import { unlocksAt } from '../src/gameplay/unlocks';
import { migrateSave } from '../src/services/migrate';

const HOUR = 3_600_000;
const T0 = 100 * HOUR;
const village = (buildingId: BuildingId, extra: Partial<PlacedBuilding> = {}): SaveData => ({
  ...TEST_SAVE,
  player: { coins: 1_000_000, gems: 0, totalXp: 1_000_000 },
  buildings: [{ buildingId, lotId: 'norte', readyAt: 0, job: null, ...extra }],
});

describe('reformas', () => {
  it('cobra, segue no nível antigo durante a obra e termina sozinha', () => {
    const before = village('warehouse');
    const save = renovate(before, 'norte', T0);
    expect(before.player.coins - save.player.coins).toBe(RENOVATIONS.warehouse[0].cost);
    const end = T0 + RENOVATION_SECONDS[0] * 1000;
    expect(storageCapacity(save, end - 1)).toBe(WAREHOUSE_CAPACITY[0]);
    expect(storageCapacity(save, end)).toBe(WAREHOUSE_CAPACITY[1]);
    expect([lotViews(save, end - 1)[0], lotViews(save, end)[0]]).toMatchObject([{ level: 1, renovating: true, status: 'idle' }, { level: 2, renovating: false }]);
    expect([renovationCount(save, end - 1), renovationCount(save, end)]).toEqual([0, 1]);
    expect(renovate(save, 'norte', end - 1)).toBe(save);
    expect(renovate(save, 'norte', end).buildings[0]!.level).toBe(3);
    expect(soundForChange(before, save)).toBe('build');
  });

  it('recusa sem moedas, sem nível, durante a obra e no máximo', () => {
    const save = village('market');
    for (const refused of [
      { ...save, player: { ...save.player, coins: RENOVATIONS.market[0].cost - 1 } },
      { ...save, player: { ...save.player, totalXp: 0 } },
      village('market', { readyAt: T0 + 1 }),
      village('market', { level: MAX_BUILDING_LEVEL, upgradedAt: 1 }),
    ]) expect(renovate(refused, 'norte', T0)).toBe(refused);
    expect(renovate(save, 'nada', T0)).toBe(save);
    expect(nextRenovation(village('market', { level: MAX_BUILDING_LEVEL }).buildings[0]!)).toBeNull();
  });

  it('cada construção melhora no que ela faz', () => {
    expect(ensureOrders(village('market', { level: 3 }), T0).orders).toHaveLength(ORDER_SLOTS[2]);
    const fish = { inventory: { 'tainha:normal': 30 } };
    expect(startJob({ ...village('fishmonger', { level: 2 }), ...fish }, 'norte', 'tainha:normal', BATCH_SIZES[1], T0).buildings[0]!.job?.quantity).toBe(BATCH_SIZES[1]);
    const small = { ...village('fishmonger'), ...fish };
    expect(startJob(small, 'norte', 'tainha:normal', BATCH_SIZES[1], T0)).toBe(small);
    const time = (level: number): number => {
      const [job] = cook({ ...village('kitchen', { level }), inventory: { 'tainha:normal': 1 }, pantry: { tomate: 9, coentro: 9 } }, 'caldo', T0).kitchen.jobs;
      return job!.endsAt - job!.startedAt;
    };
    expect(time(4) / time(1)).toBeCloseTo(COOK_TIME[3], 2);
    const income = (level: number) => {
      const save = village('cottage', { level });
      return incomeState(save, save.buildings[0]!, T0)!;
    };
    expect(income(4).perHour).toBe(40 * INCOME_FACTOR[3]);
    expect(income(4).cap).toBe(40 * INCOME_FACTOR[3] * (4 + EXTRA_INCOME_HOURS[3]));
  });

  it('todo nível compensa, custa mais que o anterior e é alcançável', () => {
    for (const table of [ORDER_SLOTS, WAREHOUSE_CAPACITY, BATCH_SIZES, INCOME_FACTOR, EXTRA_INCOME_HOURS]) {
      expect(table).toHaveLength(MAX_BUILDING_LEVEL);
      expect([...table].sort((a, b) => a - b)).toEqual([...table]);
    }
    for (const b of BUILDINGS) {
      const tiers = RENOVATIONS[b.id];
      expect(tiers).toHaveLength(MAX_BUILDING_LEVEL - 1);
      const steps = [{ cost: b.cost, minLevel: b.minLevel }, ...tiers];
      steps.slice(1).forEach((t, i) => {
        expect(t.cost, b.name).toBeGreaterThan(steps[i]!.cost);
        expect(t.minLevel, b.name).toBeGreaterThan(steps[i]!.minLevel);
        expect(t.minLevel).toBeLessThanOrEqual(LEVEL_THRESHOLDS.length);
      });
    }
    expect(unlocksAt(4).map((u) => u.name)).toContain('Mercado nível 2');
  });

  it('o save guarda a reforma e descarta níveis impossíveis', () => {
    const save = renovate(village('inn'), 'norte', T0);
    expect(migrateSave(JSON.parse(JSON.stringify(save)))!.buildings).toEqual(save.buildings);
    for (const level of [0, 9, 1.5, 'x']) {
      const loaded = migrateSave({ ...village('inn'), buildings: [{ ...village('inn').buildings[0], level, upgradedAt: -1 }] })!;
      expect(levelOf(loaded.buildings[0]!, T0)).toBe(1);
    }
    expect(buildingLevel(village('inn', { readyAt: T0 + 1 }), 'inn', T0)).toBe(0);
  });
});
