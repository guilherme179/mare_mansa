import { describe, expect, it } from 'vitest';
import { TEST_SAVE } from '../src/app/testSave';
import { INITIAL_SAVE } from '../src/config/game';
import { AREA_EDGES, EDGES, HOMES, NODES, type NodeId } from '../src/config/village';
import { createRandom } from '../src/core/random';
import { RESIDENTS } from '../src/data/residents';
import { pickSpecies } from '../src/gameplay/catch';
import { dishOfDay, DISH_PERIOD_MS, sellToRestaurant } from '../src/gameplay/restaurant';
import { activeBait, buyBait, consumeBait, selectBait } from '../src/gameplay/shop';

describe('iscas', () => {
  it('compra o pacote, já usa e gasta uma por lançamento', () => {
    let save = buyBait(TEST_SAVE, 'minhoca');
    expect(activeBait(save)?.id).toBe('minhoca');
    for (let i = 0; i < 10; i++) save = consumeBait(save);
    expect(save.baits.minhoca).toBe(0);
    expect(activeBait(save)).toBeNull();
    expect(consumeBait(save)).toBe(save);
  });

  it('respeita nível e moedas, e não usa o que não tem', () => {
    expect(buyBait(INITIAL_SAVE, 'camarao')).toBe(INITIAL_SAVE);
    expect(selectBait(INITIAL_SAVE, 'especial')).toBe(INITIAL_SAVE);
  });

  it('isca melhor traz mais peixe que não é comum', () => {
    const share = (boost: number): number => {
      const random = createRandom(3);
      let better = 0;
      for (let i = 0; i < 2000; i++) if (pickSpecies(8, random, { rareBoost: boost }).rarity !== 'comum') better++;
      return better;
    };
    expect(share(3)).toBeGreaterThan(share(1) * 1.3);
  });
});

describe('restaurante', () => {
  it('paga o dobro só pelo peixe do dia', () => {
    const { species } = dishOfDay(TEST_SAVE, 0);
    const save = { ...TEST_SAVE, inventory: { [`${species.id}:normal`]: 2 } };
    const sale = sellToRestaurant(save, `${species.id}:normal`, 2, 0);
    expect(sale.coins).toBe(species.basePrice * 4);
    const other = species.id === 'sardinha' ? 'tainha:normal' : 'sardinha:normal';
    const wrong = { ...TEST_SAVE, inventory: { [other]: 1 } };
    expect(sellToRestaurant(wrong, other, 1, 0).save).toBe(wrong);
  });

  it('muda o cardápio com o tempo', () => {
    const seen = new Set(Array.from({ length: 30 }, (_, i) => dishOfDay(TEST_SAVE, i * DISH_PERIOD_MS).species.id));
    expect(seen.size).toBeGreaterThan(3);
  });
});

describe('caminhos', () => {
  it('dá para chegar a todos os pontos e todo morador tem casa', () => {
    const reached = new Set<NodeId>(['dock']);
    const edges = [...EDGES, ...Object.values(AREA_EDGES).flat()];
    for (let i = 0; i < edges.length; i++) {
      for (const [a, b] of edges) {
        if (reached.has(a)) reached.add(b);
        if (reached.has(b)) reached.add(a);
      }
    }
    expect(reached.size).toBe(Object.keys(NODES).length);
    for (const r of RESIDENTS) expect(HOMES[r.id], r.id).toBeDefined();
  });
});
