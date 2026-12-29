import type { BatchedMesh, InstancedMesh, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { CROPS } from '../src/data/crops';
import { createGarden, growth, type PlotView } from '../src/entities/Garden';

const all = (view: PlotView): PlotView[] => Array.from({ length: 12 }, () => view);

describe('horta', () => {
  it('oferece doze canteiros para tocar, um em cada lugar', () => {
    const { pickables } = createGarden();
    expect(pickables.map((p) => p.userData.plot)).toEqual(Array.from({ length: 12 }, (_, i) => i));
    expect(new Set(pickables.map((p) => `${p.position.x},${p.position.z}`)).size).toBe(12);
  });

  it('cresce sempre, e só a colheita mostra a planta pronta', () => {
    expect(growth(0).stage).toBe(0);
    expect(growth(0.5).stage).toBe(1);
    expect(growth(1).stage).toBe(2);
    expect(growth(0.3).scale).toBeGreaterThan(growth(0.1).scale);
  });

  it('troca o desenho com o estado e cabe no orçamento de triângulos', () => {
    const garden = createGarden();
    const [surroundings, crops] = garden.object.children as [Mesh, BatchedMesh];
    const drawn = (): number => {
      let count = surroundings.geometry.index!.count;
      for (let i = 0; i < 24; i++) if (crops.getVisibleAt(i)) count += crops.getGeometryRangeAt(crops.getGeometryIdAt(i))!.indexCount;
      return count / 3;
    };
    garden.sync(all({ state: 'empty', cropId: null, progress: 0 }));
    const empty = drawn();
    for (const { id } of CROPS) {
      garden.sync(all({ state: 'ready', cropId: id, progress: 1 }));
      garden.update!(0.016, 1);
      expect(drawn(), id).toBeGreaterThan(empty);
      // A sombra desenha tudo de novo.
      expect(drawn() * 2, id).toBeLessThan(15_500);
    }
    garden.sync(all({ state: 'empty', cropId: null, progress: 0 }));
    expect(drawn()).toBe(empty);
  });
});

describe('aviso de colheita', () => {
  it('mostra uma bolinha para cada canteiro pronto e some depois da colheita', () => {
    const garden = createGarden();
    const ready = garden.object.getObjectByName('ready') as InstancedMesh;
    const plots = (states: PlotView['state'][]): PlotView[] =>
      Array.from({ length: 12 }, (_, i) => {
        const state = states[i] ?? 'locked';
        return { state, cropId: state === 'ready' || state === 'growing' ? 'tomate' : null, progress: state === 'ready' ? 1 : 0.9 };
      });
    garden.sync(plots(['ready', 'growing', 'ready', 'empty']));
    garden.update?.(0.016, 1);
    expect([ready.count, ready.visible]).toEqual([2, true]);
    garden.sync(plots(['empty', 'growing', 'empty', 'empty']));
    garden.update?.(0.016, 1);
    expect([ready.count, ready.visible]).toEqual([0, false]);
  });
});
