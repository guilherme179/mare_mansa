import { InstancedMesh, Matrix4, Raycaster, Vector3, type BufferGeometry, type Mesh } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { areaAt, AREAS, type AreaId } from '../src/config/areas';
import { SCENERY } from '../src/config/scenery';
import { LAYOUT, TERRAIN } from '../src/config/world';
import { createWilds } from '../src/entities/Wilds';
import { createVegetation } from '../src/render/environment/Vegetation';
import { distanceToPaths, shoreDistance, terrainHeight } from '../src/world/terrain';

// Estes montam a mata inteira: com o computador ocupado, passam dos 5 segundos de praxe.
vi.setConfig({ testTimeout: 20_000 });

const IDS = AREAS.map((a) => a.id);
const all = (cleared: number, open = false) => IDS.map((id) => ({ id, cleared, open }));

/** Um mundo por teste, com atalhos para olhar o que está desenhado. */
function setup(cleared: number, open = false) {
  const wilds = createWilds();
  wilds.sync(all(cleared, open));
  const mesh = (id: AreaId) => wilds.object.getObjectByName(`wilds-${id}`) as Mesh<BufferGeometry>;
  const triangles = (id: AreaId): number => mesh(id).geometry.drawRange.count / 3;
  /** Vértices desenhados, sem repetir. */
  const points = (id: AreaId): Vector3[] => {
    const { geometry } = mesh(id);
    const used = new Set(geometry.index!.array.slice(0, geometry.drawRange.count));
    return [...used].map((i) => new Vector3().fromBufferAttribute(geometry.getAttribute('position'), i));
  };
  return { wilds, mesh, triangles, points };
}
const sum = (count: (id: AreaId) => number): number => IDS.reduce((total, id) => total + count(id), 0);

describe('mata das áreas novas', () => {
  it('fica dentro da área e fora do mar, e deixa livre a trilha que chega na placa', () => {
    const { points } = setup(0);
    for (const { id, sign } of AREAS) {
      // A própria placa fica do lado de fora da borda. São milhares de pontos: junta os errados e confere uma vez.
      const wrong = points(id).filter((p) => Math.hypot(p.x - sign.u, p.z - sign.v) >= 1.25
        && (areaAt(p.x, p.z) !== id || shoreDistance(p.x, p.z) <= 0 || distanceToPaths(p.x, p.z, LAYOUT.paths) <= 0.7));
      expect(wrong.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`), id).toEqual([]);
    }
  });

  it('não cobre a placa para quem olha da câmera', () => {
    const { mesh } = setup(0);
    for (const { id, sign } of AREAS) {
      const board = new Vector3(sign.u, terrainHeight(sign.u, sign.v) + 1.2, sign.v);
      const toCamera = new Vector3(0, Math.sin(0.6155), Math.cos(0.6155));
      const start = board.clone().addScaledVector(toCamera, 30);
      const [hit] = new Raycaster(start, toCamera.clone().negate()).intersectObject(mesh(id));
      expect(hit!.point.distanceTo(board), id).toBeLessThan(0.4);
    }
  });

  it('diminui com a limpeza, começando pela entrada', () => {
    const { wilds, points } = setup(0);
    /** Soma das alturas do que está de pé, perto ou longe da entrada. */
    const height = (id: AreaId, near: boolean): number => {
      const gate = LAYOUT.areaPaths[id][0]!.points[0]!;
      const seen = points(id).filter((p) => (Math.hypot(p.x - gate[0], p.z - gate[1]) < 8) === near);
      return seen.reduce((total, p) => total + Math.max(0, p.y - terrainHeight(p.x, p.z)), 0);
    };
    const before = IDS.map((id) => [height(id, true), height(id, false)] as const);
    const left = (): number[] => IDS.map((id) => height(id, true) + height(id, false));
    let last = left();
    for (const cleared of [0.3, 0.7, 0.99]) {
      wilds.sync(all(cleared));
      const now = left();
      now.forEach((n, i) => expect(n, `${IDS[i]} em ${cleared}`).toBeLessThan(last[i]!));
      last = now;
      if (cleared === 0.3) IDS.forEach((id, i) => expect(height(id, true) / before[i]![0], id).toBeLessThan(height(id, false) / before[i]![1]));
    }
  });

  it('muda aos poucos, e só quando a limpeza anda', () => {
    const { wilds, mesh } = setup(0.4);
    const version = (): number => mesh('bosque').geometry.index!.version;
    const before = version();
    wilds.sync(all(0.4));
    wilds.sync(all(0.4005));
    expect(version()).toBe(before);
    wilds.sync(all(0.41));
    expect(version()).toBeGreaterThan(before);
  });

  it('aberta, sobra só o cenário: nada em terreno, trilha ou mar', () => {
    const { points } = setup(1, true);
    const fresh = setup(0);
    fresh.wilds.sync(all(1, true));
    for (const id of IDS) {
      expect(points(id).length, id).toBe(fresh.points(id).length);
      for (const p of points(id)) {
        const label = `${id} em ${p.x.toFixed(1)},${p.z.toFixed(1)}, altura ${(p.y - terrainHeight(p.x, p.z)).toFixed(1)}`;
        expect(shoreDistance(p.x, p.z), label).toBeGreaterThan(0);
        // Copas podem passar por cima; o que alguém alcança, não.
        if (p.y - terrainHeight(p.x, p.z) > 2) continue;
        expect(distanceToPaths(p.x, p.z), label).toBeGreaterThanOrEqual(0.7);
        for (const lot of LAYOUT.lots) {
          const [du, dv, cos, sin] = [p.x - lot.u, p.z - lot.v, Math.cos(lot.rotation), Math.sin(lot.rotation)];
          const front = du * sin + dv * cos;
          expect(Math.abs(du * cos - dv * sin) < 2 && front > -1.5 && front < 1.9, label).toBe(false);
        }
        // E tudo que está junto do chão tem o seu círculo, onde enfeite não cabe.
        if (p.y - terrainHeight(p.x, p.z) > 1) continue;
        expect(Math.min(...SCENERY[id].blocks.map(([u, v, r]) => Math.hypot(p.x - u, p.z - v) - r)), label).toBeLessThan(0.35);
      }
    }
  });

  it('a placa recebe toque até a área abrir', () => {
    const { wilds } = setup(0.5);
    expect(wilds.pickables.map((p) => p.userData.areaId)).toEqual(IDS);
    wilds.object.updateMatrixWorld(true);
    const touched = (): number => AREAS.filter(({ sign }) => new Raycaster(new Vector3(sign.u, 20, sign.v), new Vector3(0, -1, 0)).intersectObjects(wilds.pickables, false).length > 0).length;
    expect(touched()).toBe(3);
    wilds.sync(all(1, true));
    expect(touched()).toBe(0);
  });

  it('cabe no orçamento', () => {
    const { wilds, triangles } = setup(0);
    const meshes = wilds.object.children.filter((c) => c.name.startsWith('wilds-'));
    expect(meshes).toHaveLength(3);
    // Cada triângulo conta duas vezes: na imagem e na sombra.
    const closed = sum(triangles) * 2;
    expect(closed).toBeLessThanOrEqual(100_000);
    wilds.sync(all(1, true));
    const vegetation = createVegetation();
    vegetation.setAreas(all(1, true));
    const grass = grassOf(vegetation).reduce((total, m) => total + (m.count * m.geometry.index!.count) / 3, 0);
    expect(sum(triangles) * 2 + grass).toBeLessThan(closed);
  });
});

const grassOf = (vegetation: ReturnType<typeof createVegetation>, name = 'grass-'): InstancedMesh[] => {
  const found: InstancedMesh[] = [];
  vegetation.object.traverse((o) => { if (o instanceof InstancedMesh && o.name.startsWith(name)) found.push(o); });
  return found;
};

describe('grama das áreas novas', () => {
  const spots = (mesh: InstancedMesh): { u: number; v: number; size: number }[] => Array.from({ length: mesh.count }, (_, i) => {
    const m = new Matrix4();
    mesh.getMatrixAt(i, m);
    return { u: m.elements[12]!, v: m.elements[14]!, size: m.getMaxScaleOnAxis() };
  });

  it('volta com a limpeza, um pouco mais rala que na vila, e respeita a qualidade', () => {
    const vegetation = createVegetation();
    const areas = grassOf(vegetation);
    expect(areas).toHaveLength(6);
    expect(areas.some((m) => m.visible)).toBe(false);
    vegetation.setAreas(all(0.5));
    const half = areas.map((m) => m.count);
    vegetation.setAreas(all(1, true));
    areas.forEach((m, i) => expect(m.count / half[i]!).toBeCloseTo(2, 1));
    // Tufos por unidade quadrada de chão livre, em cada área e na vila.
    const density = (mesh: InstancedMesh, id: AreaId | null, { u, v, halfU, halfV }: { u: number; v: number; halfU: number; halfV: number }): number => {
      let ground = 0;
      for (let x = u - halfU; x < u + halfU; x++) for (let z = v - halfV; z < v + halfV; z++) ground += Number(areaAt(x, z) === id && shoreDistance(x, z) >= 2.6 && distanceToPaths(x, z) >= 0.9);
      return mesh.count / ground;
    };
    const village = density(grassOf(vegetation, 'grass')[0]!, null, TERRAIN.island);
    AREAS.forEach(({ id, land }, i) => {
      const ratio = density(areas[i * 2]!, id, land) / village;
      expect(ratio, id).toBeGreaterThan(0.5);
      expect(ratio, id).toBeLessThan(1);
    });
    const full = areas.map((m) => m.count);
    vegetation.setGrassDensity(0.4);
    areas.forEach((m, i) => expect(m.count).toBe(Math.round(full[i]! * 0.4)));
  });

  it('fica na área e sai de baixo do cenário e dos enfeites', () => {
    const vegetation = createVegetation();
    vegetation.setAreas(all(1, true));
    vegetation.clearGrass([[1.2, -40, 1]]);
    for (const mesh of grassOf(vegetation)) {
      const id = mesh.name.slice('grass-'.length) as AreaId;
      for (const { u, v, size } of spots(mesh)) {
        expect(areaAt(u, v)).toBe(id);
        expect(distanceToPaths(u, v)).toBeGreaterThanOrEqual(0.9);
        for (const [bu, bv, r] of SCENERY[id].blocks) expect(Math.hypot(u - bu, v - bv)).toBeGreaterThanOrEqual(r - 1e-4);
        if (Math.hypot(u - 1.2, v + 40) < 1) expect(size).toBe(0);
      }
    }
  });
});
