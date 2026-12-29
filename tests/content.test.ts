import { formatDuration } from '../src/ui/format';
import { describe, expect, it } from 'vitest';
import { TEST_SAVE } from '../src/app/testSave';
import { INITIAL_SAVE } from '../src/config/game';
import { DECORATIONS } from '../src/data/decorations';
import { FISH } from '../src/data/fish';
import { GOALS } from '../src/data/goals';
import { LAYOUT } from '../src/config/world';
import { startExpedition } from '../src/gameplay/expedition';
import { activeGoals, claimGoal } from '../src/gameplay/goals';
import { unlocksAt } from '../src/gameplay/unlocks';
import { buyDecoration, buyUpgrade } from '../src/gameplay/upgrades';
import { migrateSave } from '../src/services/migrate';
import { terrainHeight } from '../src/world/terrain';

describe('melhorias e enfeites', () => {
  it('cobra e respeita o nível e o limite', () => {
    let save = TEST_SAVE;
    for (let i = 0; i < 5; i++) save = buyUpgrade(save, 'rod');
    expect(save.upgrades.rod).toBe(3);
    expect(save.player.coins).toBe(TEST_SAVE.player.coins - 120 - 350 - 800);
    expect(buyUpgrade(INITIAL_SAVE, 'rod')).toBe(INITIAL_SAVE);
  });

  it('motor e porão mudam a expedição', () => {
    const upgraded = buyUpgrade(buyUpgrade(TEST_SAVE, 'engine'), 'hold');
    const trip = startExpedition(upgraded, 'media', 0, 1).expedition!;
    expect(trip.endsAt).toBeLessThan(5 * 60_000);
    expect(trip.catches).toBeGreaterThan(9);
  });

  it('compra cada enfeite uma vez, em terra firme', () => {
    const once = buyDecoration(TEST_SAVE, 'bench');
    expect(once.decorations).toEqual(['bench']);
    expect(buyDecoration(once, 'bench')).toBe(once);
    for (const d of DECORATIONS) {
      const { u, v } = LAYOUT.decorations[d.id];
      expect(terrainHeight(u, v), d.id).toBeGreaterThan(0.1);
    }
  });
});

describe('metas', () => {
  it('mostra três e só paga a meta cumprida', () => {
    expect(activeGoals(INITIAL_SAVE)).toHaveLength(3);
    expect(claimGoal(INITIAL_SAVE, 'catch-3', 0).goal).toBeNull();
    const done = { ...INITIAL_SAVE, stats: { ...INITIAL_SAVE.stats, caught: 3 } };
    const result = claimGoal(done, 'catch-3', 0);
    expect(result.save.player.coins).toBe(INITIAL_SAVE.player.coins + 30);
    expect(activeGoals(result.save).map((g) => g.id)).not.toContain('catch-3');
    expect(claimGoal(result.save, 'catch-3', 0).goal).toBeNull();
  });

  it('tem ids únicos e metas de espécies alcançáveis', () => {
    expect(new Set(GOALS.map((g) => g.id)).size).toBe(GOALS.length);
    for (const g of GOALS) if (g.objective.kind === 'species') expect(g.objective.need).toBeLessThanOrEqual(FISH.length);
  });
});

describe('progressão', () => {
  it('todo nível de 2 a 9 libera alguma coisa', () => {
    for (let level = 2; level <= 9; level++) expect(unlocksAt(level), `nível ${level}`).not.toHaveLength(0);
  });

  it('migra a versão 3, inclusive uma expedição em andamento', () => {
    const old = {
      version: 3, player: { coins: 9, gems: 0, totalXp: 9 }, inventory: {}, discovered: {}, buildings: [], orders: [], orderSerial: 4,
      expedition: { durationId: 'media', startedAt: 1, endsAt: 2, seed: 3, level: 1 },
    };
    expect(migrateSave(old)).toMatchObject({ version: 6, orderSerial: 4, expedition: { catches: 9 }, decorations: [], stats: { caught: 0 } });
  });
});

describe('nomes das novidades', () => {
  it('usa o mesmo nome que a Loja de Pesca mostra', () => {
    const names = Array.from({ length: 10 }, (_, i) => unlocksAt(i + 1)).flat().filter((u) => u.kind === 'upgrade').map((u) => u.name);
    expect(names).toEqual(expect.arrayContaining(['Vara de fibra', 'Vara do mestre', 'Molinete leve', 'Motor do barco I']));
  });
});

describe('tempo na tela', () => {
  it('troca os segundos por horas quando a espera é longa', () => {
    expect([30_000, 90_000, 3_599_000, 3_600_000, 10_790_000].map(formatDuration)).toEqual(['0:30', '1:30', '59:59', '1 h', '2 h 59 min']);
  });
});
