import { Mesh, Raycaster, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { ahead } from '../src/config/seaSpots';
import { LAYOUT } from '../src/config/world';
import { FESTIVALS } from '../src/data/festivals';
import { createFestivalBoat } from '../src/entities/FestivalBoat';

const setup = () => {
  const boat = createFestivalBoat();
  /** Malhas que a placa desenha; os volumes de toque ficam de fora. */
  const drawn = (): Mesh<BufferGeometry>[] =>
    boat.object.children.filter((c): c is Mesh<BufferGeometry> => c instanceof Mesh && (c.material as { visible: boolean }).visible);
  const sail = (seconds: number, each?: () => void): void => {
    for (let t = 0; t < seconds; t += 0.05) {
      boat.update!(0.05, t);
      each?.();
    }
  };
  /** Pontos do barco no plano da vila. */
  const points = (): Vector3[] => {
    boat.object.updateMatrixWorld(true);
    return drawn().flatMap((mesh) => {
      const p = mesh.geometry.getAttribute('position');
      return Array.from({ length: p.count }, (_, i) => new Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld));
    });
  };
  const touch = (): boolean => {
    boat.object.updateMatrixWorld(true);
    const { u, v } = LAYOUT.festivalBoat;
    return new Raycaster(new Vector3(u, 30, v), new Vector3(0, -1, 0)).intersectObjects(boat.pickables, false).length > 0;
  };
  return { boat, drawn, sail, points, touch };
};

/** Quanto falta para a parte de baixo do barco encostar em cada vizinho. */
function gaps(points: readonly Vector3[]): number {
  const { dock, rowboat, buoys, boat, fishing } = LAYOUT;
  const spots = [[rowboat.u, rowboat.v, 1.3], [boat.u, boat.v, 2.4], [...ahead(fishing, fishing.reach[0]), 0.3], [...ahead(fishing, fishing.reach[1]), 0.3], ...buoys.map(([u, v]) => [u, v, 0.36])] as const;
  const [half, end] = [dock.width / 2 + 0.17, dock.startV + dock.length + 2];
  return points.filter((p) => p.y < 1.6).reduce((least, { x, z }) => {
    const pier = Math.hypot(Math.max(0, Math.abs(x - dock.u) - half), Math.max(0, z - end));
    return Math.min(least, pier, ...spots.map(([u, v, r]) => Math.hypot(x - u!, z - v!) - r!));
  }, Infinity);
}

describe('Barco da Festa', () => {
  it('sem festa, não aparece nem recebe toque', () => {
    const { boat, drawn, sail, touch } = setup();
    boat.setFestival(null, true);
    sail(1);
    expect([boat.object.visible, drawn().length, touch()]).toEqual([false, 0, false]);
  });

  it('veste cada festa dentro do orçamento, sem nada quebrado', () => {
    const { boat, drawn, points, touch } = setup();
    const looks = FESTIVALS.map(({ id }) => {
      boat.setFestival(id, true);
      expect([boat.object.visible, touch()], id).toEqual([true, true]);
      expect(drawn().length, id).toBeLessThanOrEqual(3);
      expect(drawn().reduce((sum, m) => sum + m.geometry.index!.count / 3, 0), id).toBeLessThanOrEqual(5000);
      expect(points().every((p) => Number.isFinite(p.x + p.y + p.z)), id).toBe(true);
      return drawn().map((m) => m.geometry.getAttribute('position').count).join();
    });
    expect(new Set(looks).size).toBe(FESTIVALS.length);
  });

  it('trocar de festa libera a anterior, e repetir a mesma não refaz nada', () => {
    const { boat, drawn, sail } = setup();
    boat.setFestival('natal', true);
    const before = drawn().map((m) => m.geometry);
    const freed: BufferGeometry[] = [];
    for (const g of before) g.addEventListener('dispose', () => freed.push(g));
    boat.setFestival('natal');
    expect(drawn().map((m) => m.geometry)).toEqual(before);
    boat.setFestival('virada');
    // O casco continua o mesmo; o resto da festa velha sai da memória.
    expect(freed).toEqual(before.slice(1));
    expect(drawn()).toHaveLength(before.length);
    boat.setFestival(null);
    sail(LAYOUT.festivalBoat.seconds + 1);
    expect([boat.object.visible, drawn().length]).toEqual([false, 1]);
  });

  it('chega e parte navegando, sem encostar no cais, no bote, nas boias nem no barco de pesca', () => {
    const { boat, sail, points, touch } = setup();
    boat.setFestival('regata');
    expect(touch()).toBe(false);
    let least = Infinity;
    let step = 0;
    const check = (): void => {
      if (step++ % 8 === 0 && boat.object.visible) least = Math.min(least, gaps(points()));
    };
    sail(LAYOUT.festivalBoat.seconds + 3, check);
    expect(touch()).toBe(true);
    expect(boat.object.position.x).toBeCloseTo(LAYOUT.festivalBoat.u);
    expect(boat.object.rotation.y).toBeCloseTo(LAYOUT.festivalBoat.rotation, 1);
    boat.setFestival(null);
    expect(touch()).toBe(false);
    sail(LAYOUT.festivalBoat.seconds + 1, check);
    expect(boat.object.visible).toBe(false);
    expect(least).toBeGreaterThan(0.1);
  });
});
