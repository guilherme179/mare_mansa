import { describe, expect, it } from 'vitest';
import type { PlacedDecoration, SaveData } from '../shared/save';
import { TEST_SAVE } from '../src/app/testSave';
import { soundForChange } from '../src/app/soundEvents';
import { AREAS } from '../src/config/areas';
import { decorationById, OLD_SPOTS } from '../src/config/decorations';
import { INITIAL_SAVE } from '../src/config/game';
import { MAX_ROADS, ROADS } from '../src/config/roads';
import { LAYOUT } from '../src/config/world';
import { SHOP_DECORATIONS } from '../src/data/decorations';
import { createStreetFurniture } from '../src/entities/StreetFurniture';
import { copiesOf, spotRefusal } from '../src/gameplay/decorating';
import { orderReward } from '../src/gameplay/orders';
import { replay } from '../src/gameplay/perform';
import { LEVEL_THRESHOLDS } from '../src/data/levels';
import { improveRoads, roadLevel, roadsRefusal } from '../src/gameplay/roads';
import { visibleVillage } from '../src/gameplay/visits';
import { migrateSave } from '../src/services/migrate';
import { resettle } from '../src/services/resettle';
import type { InstancedMesh } from 'three';

const T0 = Date.UTC(2027, 0, 10, 12);
const rich: SaveData = { ...TEST_SAVE, player: { coins: 1e6, gems: 0, totalXp: LEVEL_THRESHOLDS.at(-1)! } };

describe('estradas da ilha', () => {
  it('melhoram uma vez de cada, do cascalho ao calçadão', () => {
    let save = rich;
    let now = T0;
    for (let level = 2; level <= MAX_ROADS; level++) {
      const { cost, seconds } = ROADS[level - 1]!;
      const next = improveRoads(save, now);
      expect(next.refusal).toBeNull();
      expect(next.save.player.coins).toBe(save.player.coins - cost);
      // Durante a obra ainda vale o piso antigo, e não dá para começar outra.
      expect(roadLevel(next.save, now)).toBe(level - 1);
      expect(improveRoads(next.save, now + 1)).toEqual({ save: next.save, refusal: 'busy' });
      now += seconds * 1000;
      save = next.save;
      expect(roadLevel(save, now)).toBe(level);
    }
    expect(roadsRefusal(save, now)).toBe('max');
  });

  it('pedem nível e moedas', () => {
    expect(improveRoads(INITIAL_SAVE, T0)).toEqual({ save: INITIAL_SAVE, refusal: 'level' });
    const poor = { ...rich, player: { ...rich.player, coins: ROADS[1]!.cost - 1 } };
    expect(improveRoads(poor, T0)).toEqual({ save: poor, refusal: 'coins' });
  });

  it('fazem as encomendas pagar mais, só depois de prontas', () => {
    const order = { id: 1, customerId: 'cida', lines: [{ speciesId: 'garoupa', form: 'fresco', quantity: 3 }], availableAt: 0 };
    const plain = orderReward(rich, order, T0).coins;
    const { save } = improveRoads(rich, T0);
    expect(orderReward(save, order, T0).coins).toBe(plain);
    const after = save.roads.upgradedAt;
    expect(orderReward(save, order, after).coins / plain).toBeCloseTo(1 + ROADS[1]!.bonus, 2);
  });

  it('o servidor repete a obra, o amigo vê o piso e a obra tem som', () => {
    const save = replay(rich, { name: 'improveRoads', args: [], at: T0 });
    expect(save).toEqual(improveRoads(rich, T0).save);
    expect(visibleVillage(save).roads).toEqual(save.roads);
    expect(soundForChange(rich, save)).toBe('build');
  });

  it('piso inválido no save volta para terra batida', () => {
    for (const roads of [undefined, null, { level: 9, upgradedAt: 0 }, { level: '3' }]) expect(migrateSave({ ...rich, roads })!.roads).toEqual({ level: 1, upgradedAt: 0 });
    expect(migrateSave({ ...rich, roads: { level: 3, upgradedAt: 5 } })!.roads).toEqual({ level: 3, upgradedAt: 5 });
  });

  it('postes e floreiras aparecem com o piso e dão lugar aos enfeites', () => {
    const street = createStreetFurniture();
    const [lamps, planters] = street.object.children as InstancedMesh[];
    street.sync(2, []);
    expect([lamps!.visible, planters!.visible]).toEqual([false, false]);
    street.sync(3, []);
    expect([lamps!.visible, planters!.visible]).toEqual([true, false]);
    street.sync(4, []);
    const all = lamps!.count;
    expect(all).toBeGreaterThan(12);
    expect(planters!.count).toBeGreaterThan(12);
    const [u, v] = [lamps!.instanceMatrix.array[12]!, lamps!.instanceMatrix.array[14]!];
    street.sync(4, [[u, v, 0.5]]);
    expect(lamps!.count).toBe(all - 1);
  });
});

describe('mudança para a ilha maior', () => {
  const old = (decorations: PlacedDecoration[], areas = {}) => {
    const { roads: _roads, ...rest } = structuredClone(rich);
    return { ...rest, version: 12, decorations, areas };
  };

  it('os enfeites ficam ao lado do mesmo vizinho', () => {
    // Um canteiro na frente do terreno do centro antigo, em (0,2, -10,2).
    const [flower] = migrateSave(old([{ id: 'flowerbed', u: 2.8, v: -10.4, rotation: 0 }]))!.decorations;
    const lot = LAYOUT.lots.find((l) => l.id === 'centro')!;
    expect(Math.hypot(flower!.u - lot.u, flower!.v - lot.v)).toBeLessThan(5);
  });

  it('com a vila cheia, tudo cabe ou volta em moedas, e termina depressa', () => {
    const shop = SHOP_DECORATIONS.map((d) => d.id);
    const crowd = Array.from({ length: 80 }, (_, i): PlacedDecoration => ({ id: shop[i % shop.length]!, u: -18 + (i % 13) * 3, v: -1.5 - Math.floor(i / 13) * 3.6, rotation: (i % 4) * 0.8 }));
    const start = performance.now();
    const { decorations, coins } = resettle(crowd, []);
    expect(performance.now() - start).toBeLessThan(1500);
    decorations.forEach((d, i) => expect(spotRefusal(decorations, d.id, d, i), d.id).toBeNull());
    expect(decorations.length).toBeGreaterThan(72);
    const value = (list: readonly PlacedDecoration[]): number => list.reduce((sum, d) => sum + decorationById(d.id)!.cost, 0);
    expect(value(decorations) + coins).toBe(value(crowd));
    expect(migrateSave(old(crowd))!.player.coins).toBe(rich.player.coins + coins);
  });

  it('quem abriu as áreas mantém os enfeites de lá', () => {
    const areas = Object.fromEntries(AREAS.map((a) => [a.id, 1]));
    const save = migrateSave(old([{ id: 'bench', u: 32, v: -14.8, rotation: 0 }], areas))!;
    expect(save.decorations[0]!.u).toBeGreaterThan(32.6);
    expect(Object.keys(OLD_SPOTS).every((id) => copiesOf(save, id) > 0)).toBe(true);
  });
});
