import { describe, expect, it } from 'vitest';
import { finishAll, raiseTo } from '../src/app/devGrants';
import { TEST_SAVE } from '../src/app/testSave';
import { INITIAL_SAVE } from '../src/config/game';
import { levelFromXp } from '../src/gameplay/progression';

const NOW = 1_800_000_000_000;
const LATER = NOW + 9e7;
const levelOf = (level: string, save = INITIAL_SAVE): number => levelFromXp(raiseTo(save, level).player.totalXp).level;

describe('atalhos de teste', () => {
  it('sobe até o nível pedido, nunca desce, e ignora pedido sem sentido', () => {
    expect(levelOf('max')).toBe(20);
    expect(levelOf('12')).toBe(12);
    expect(levelOf('3', raiseTo(INITIAL_SAVE, 'max'))).toBe(20);
    for (const odd of ['0', '99', 'abc', '']) expect(raiseTo(INITIAL_SAVE, odd)).toBe(INITIAL_SAVE);
  });

  it('termina o que está em andamento e não mexe no que já acabou', () => {
    const busy = {
      ...TEST_SAVE,
      buildings: [
        { buildingId: 'market', lotId: 'centro', readyAt: 5, job: null },
        { buildingId: 'fishmonger', lotId: 'leste', readyAt: LATER, upgradedAt: LATER, level: 2, job: { output: 'sardinha:normal:file', quantity: 1, endsAt: LATER } },
      ],
      areas: { enseada: LATER },
      roads: { level: 4, upgradedAt: LATER },
      garden: [{ cropId: 'tomate', plantedAt: NOW - 5, readyAt: LATER }],
    };
    const save = finishAll(busy, NOW);
    expect(JSON.stringify(save)).not.toContain(String(LATER));
    expect(save.buildings[0]).toEqual(busy.buildings[0]);
    expect(save.roads).toEqual({ level: 4, upgradedAt: NOW });
  });
});
