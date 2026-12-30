import type { InstancedMesh, Mesh, Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { CAMERA } from '../src/config/camera';
import { ahead as castTo, SEA_SPOTS, type FarSeaId } from '../src/config/seaSpots';
import { LAYOUT, TERRAIN } from '../src/config/world';
import { createSeaSpots } from '../src/entities/SeaSpots';
import { baseViewHeight } from '../src/render/cameraMath';
import type { WaterLook } from '../src/render/environment/Water';
import { createVillageScene } from '../src/scenes/VillageScene';

const IDS = Object.keys(SEA_SPOTS) as FarSeaId[];

function setup() {
  let look: WaterLook | null = null;
  const seas = createSeaSpots((next) => { look = next; });
  seas.update!(0.016, 4);
  return { seas, look: () => look };
}

/** Desenhos e triângulos do quadro, contando a sombra; fora a água. */
function cost(...roots: Object3D[]): { calls: number; triangles: number } {
  const total = { calls: 0, triangles: 0 };
  const visit = (o: Object3D): void => {
    if (!o.visible) return;
    const mesh = o as Mesh;
    if (mesh.isMesh || (o as { isLine?: boolean }).isLine) {
      const passes = mesh.castShadow ? 2 : 1;
      const { index, attributes } = mesh.geometry;
      const copies = (mesh as InstancedMesh).isInstancedMesh ? (mesh as InstancedMesh).count : 1;
      total.calls += passes;
      if (mesh.isMesh) total.triangles += ((index?.count ?? attributes.position!.count) / 3) * copies * passes;
    }
    o.children.forEach(visit);
  };
  roots.forEach(visit);
  return total;
}

describe('cenários dos mares distantes', () => {
  it.each(IDS)('%s monta e cabe no orçamento em qualquer momento', (id) => {
    const { seas } = setup();
    seas.show(id);
    for (let time = 0; time < 60; time += 1.7) {
      seas.update!(0.016, time);
      const { calls, triangles } = cost(seas.object);
      expect(calls, `em ${time}`).toBeGreaterThan(8);
      // Mais um desenho: a água.
      expect(calls + 1, `em ${time}`).toBeLessThanOrEqual(25);
      expect(triangles, `em ${time}`).toBeLessThanOrEqual(40_000);
    }
    seas.object.traverse((o) => {
      const { geometry, isMesh } = o as Mesh;
      if (isMesh) expect([...geometry.getAttribute('position')!.array].every(Number.isFinite), o.name).toBe(true);
    });
  });

  it('mostra um lugar por vez, e nada quando se volta para casa', () => {
    const { seas, look } = setup();
    expect(cost(seas.object).calls).toBe(0);
    expect(seas.lift(0, 0, 3)).toBe(0);
    for (const id of IDS) {
      seas.show(id);
      const { view, boat } = SEA_SPOTS[id];
      expect(seas.object.children.map((c) => c.name)).toContain('wake');
      expect(seas.object.children).toHaveLength(3);
      const [scene, hull] = seas.object.children;
      expect([scene!.position.x, scene!.position.z]).toEqual([view.u, view.v]);
      expect([hull!.position.x, hull!.position.z]).toEqual([boat.u, boat.v]);
      expect(look()!.center).toEqual(view);
    }
    seas.show(null);
    expect(cost(seas.object).calls).toBe(0);
    expect(look()).toBeNull();
    expect(seas.lift(0, 0, 3)).toBe(0);
  });

  it('libera as formas do lugar anterior e reaproveita o último', () => {
    const { seas } = setup();
    seas.show('recife');
    const reef = seas.object.children[0]!;
    let disposed = 0;
    reef.traverse((o) => (o as Mesh).geometry?.addEventListener('dispose', () => { disposed++; }));
    seas.show(null);
    seas.show('recife');
    expect(seas.object.children[0]).toBe(reef);
    expect(disposed).toBe(0);
    seas.show('mar-aberto');
    expect(disposed).toBe(reef.children.length);
  });

  it.each(IDS)('%s deixa o barco flutuar e tem água funda em todo o alcance do lance', (id) => {
    const { seas, look } = setup();
    seas.show(id);
    const { view, boat, fishing } = SEA_SPOTS[id];
    const depth = (u: number, v: number): number => -look()!.floor(u - view.u, v - view.v);
    const ahead = (d: number): readonly [number, number] => [boat.u + Math.sin(boat.rotation) * d, boat.v + Math.cos(boat.rotation) * d];
    for (let d = -2.3; d <= 2.3; d += 0.23) expect(depth(...ahead(d)), `casco em ${d}`).toBeGreaterThan(0.75);
    for (let d = fishing.reach[0]; d <= fishing.reach[1]; d += 0.2) expect(depth(...castTo(fishing, d)), `boia em ${d}`).toBeGreaterThan(0.6);
    // De pé na proa, e lançando para fora do barco.
    expect(Math.hypot(fishing.eye[0] - boat.u, fishing.eye[2] - boat.v)).toBeLessThan(2);
    const [near] = [castTo(fishing, fishing.reach[0])];
    expect(Math.hypot(near[0] - boat.u, near[1] - boat.v)).toBeGreaterThan(3);
  });

  it('o barco chega pela proa e para exatamente no lugar', () => {
    const { seas } = setup();
    seas.show('recife');
    const { boat } = SEA_SPOTS.recife;
    const hull = seas.object.children[1]!;
    const wake = seas.object.getObjectByName('wake')!;
    const gap = (): number => Math.hypot(hull.position.x - boat.u, hull.position.z - boat.v);
    seas.arrive(1);
    seas.update!(0.01, 5);
    expect(gap()).toBeGreaterThan(8);
    expect(wake.visible).toBe(true);
    for (let last = gap(), t = 0; t < 1.2; t += 0.1) {
      seas.update!(0.1, 5 + t);
      expect(gap()).toBeLessThanOrEqual(last);
      last = gap();
    }
    expect(gap()).toBe(0);
    expect(wake.visible).toBe(false);
  });

  it('fica longe da ilha e dos outros mares, mesmo no zoom mínimo', () => {
    /** Meia largura e meia altura do chão visível, com a folga da câmera. */
    const reach = (width: number, height: number): readonly [number, number] => {
      const half = baseViewHeight(width / height, CAMERA.viewHeight, CAMERA.viewWidth) / CAMERA.zoom.min / 2;
      return [(half * width) / height + CAMERA.spotReach, half / Math.sin(CAMERA.elevation) + CAMERA.spotReach];
    };
    const land = [0, 0, TERRAIN.extent, TERRAIN.extent] as const;
    for (const id of IDS) {
      const { u, v } = SEA_SPOTS[id].view;
      const others = IDS.filter((o) => o !== id).map((o) => [SEA_SPOTS[o].view.u, SEA_SPOTS[o].view.v, 22, 30] as const);
      for (const [width, height] of [[1440, 900], [390, 844], [2560, 1080]] as const) {
        const [ru, rv] = reach(width, height);
        for (const [cu, cv, hu, hv] of [land, ...others]) {
          expect(Math.abs(u - cu) - ru > hu || Math.abs(v - cv) - rv > hv, `${id} em ${width}x${height} vê ${cu},${cv}`).toBe(true);
        }
      }
    }
  });

  it('esconde a vila enquanto se pesca longe e a devolve igual', () => {
    const village = createVillageScene();
    const home = village.object.getObjectByName('home')!;
    const water = village.object.getObjectByName('water') as Mesh;
    const { material } = water;
    village.seaSpots.show('mar-aberto');
    village.update!(0.016, 2);
    expect(home.visible).toBe(false);
    expect(water.material).not.toBe(material);
    expect(village.seaSpots.lift(200, 210, 2)).not.toBe(0);
    village.seaSpots.show(null);
    village.update!(0.016, 3);
    expect(home.visible).toBe(true);
    expect(water.material).toBe(material);
    expect(water.position.toArray()).toEqual([0, 0, 0]);
    expect(water.renderOrder).toBe(0);
    expect(village.seaSpots.lift(200, 210, 3)).toBe(0);
    expect(village.boat.object.position.x).toBeCloseTo(LAYOUT.boat.u);
    // A vila inteira demora a montar com a máquina ocupada.
  }, 30_000);
});
