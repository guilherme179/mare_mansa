import { Matrix4, Object3D, Raycaster, Vector3, type BatchedMesh, type BufferGeometry, type Mesh, type ShaderMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { CAMERA } from '../src/config/camera';
import { DECORATING } from '../src/config/decorations';
import { DECORATIONS, type DecorationId } from '../src/data/decorations';
import { decorationModel } from '../src/entities/decorationModels';
import { HEADROOM, createDecorations, type DecorationSpot } from '../src/entities/Decorations';
import { terrainHeight } from '../src/world/terrain';

const CHEAP: readonly DecorationId[] = ['stones', 'fence', 'flowerpot', 'topiary', 'lamp', 'buoys'];
/** Quanto a peça pode passar dos `feet` onde um morador esbarraria. */
const MARGIN = 0.3;

const triangles = (g: BufferGeometry): number => g.index!.count / 3;
const total = (id: string): number => {
  const { body, moving } = decorationModel(id)!;
  return triangles(body) + (moving ? triangles(moving.geometry) : 0);
};

/** Pontos espalhados por todos os triângulos, com a parte móvel em vários momentos. */
function points(id: string): Vector3[] {
  const { body, moving } = decorationModel(id)!;
  const found: Vector3[] = [];
  const sample = (g: BufferGeometry, m: Matrix4): void => {
    const p = g.getAttribute('position');
    const corner = (i: number): Vector3 => new Vector3().fromBufferAttribute(p, g.index!.getX(i)).applyMatrix4(m);
    const steps = 4;
    for (let i = 0; i < g.index!.count; i += 3) {
      const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
      for (let s = 0; s <= steps; s++) {
        for (let t = 0; t <= steps - s; t++) {
          found.push(new Vector3().addScaledVector(a, s / steps).addScaledVector(b, t / steps).addScaledVector(c, 1 - (s + t) / steps));
        }
      }
    }
  };
  sample(body, new Matrix4());
  for (let time = 0; moving && time < 12; time += 1.3) {
    const part = new Object3D();
    moving.pose(part, time);
    part.updateMatrix();
    sample(moving.geometry, part.matrix);
  }
  return found;
}

describe('modelos dos enfeites', () => {
  for (const { id, minLevel, feet, width, ...rest } of DECORATIONS) {
    it(`${id}: cabe no orçamento de triângulos`, () => {
      expect(total(id)).toBeGreaterThan(0);
      expect(total(id)).toBeLessThanOrEqual(CHEAP.includes(id) ? 250 : minLevel >= 10 || 'gift' in rest ? 2500 : 900);
    });

    it(`${id}: só toca o chão e só atrapalha onde diz o catálogo`, () => {
      const all = points(id);
      expect(all.reduce((low, p) => Math.min(low, p.y), Infinity)).toBeLessThanOrEqual(0.01);
      const excess = (p: Vector3): number => Math.min(...feet.map(([x, z, r]) => Math.hypot(p.x - x, p.z - z) - r));
      const worst = all.filter((p) => p.y < HEADROOM).reduce((a, b) => (excess(b) > excess(a) ? b : a));
      expect(excess(worst), `em ${worst.toArray().map((n) => n.toFixed(2))}`).toBeLessThanOrEqual(MARGIN);
      expect(all.reduce((far, p) => Math.max(far, Math.abs(p.x)), 0)).toBeLessThan(width);
    });
  }

  it('dá para passar por baixo do arco e do varal', () => {
    for (const [id, half] of [['arch', 0.45], ['garland', 1.4]] as const) {
      const low = points(id).filter((p) => Math.abs(p.x) < half).map((p) => p.y);
      expect(Math.min(...low), id).toBeGreaterThan(1.75);
    }
  });

  it('duas cerquinhas lado a lado se emendam', () => {
    const xs = points('fence').filter((p) => p.y > 0.15 && p.y < 0.3).map((p) => p.x);
    const { width } = DECORATIONS.find((d) => d.id === 'fence')!;
    expect(Math.max(...xs)).toBeGreaterThanOrEqual(width / 2);
    expect(Math.min(...xs)).toBeLessThanOrEqual(-width / 2);
  });

  it('não inventa modelo para id desconhecido', () => {
    expect(decorationModel('nave')).toBeUndefined();
    expect(decorationModel('toString')).toBeUndefined();
  });
});

describe('enfeites na vila', () => {
  const at = (id: string, u: number, v = -8, rotation = 0): DecorationSpot => ({ id, u, v, rotation });
  const setup = () => {
    const entity = createDecorations();
    const mesh = entity.object.getObjectByName('decorations') as BatchedMesh;
    const ring = entity.object.getObjectByName('ring') as Mesh<BufferGeometry, ShaderMaterial>;
    const tick = (seconds = 0.016): void => entity.update!(seconds, 1);
    /** Peças desenhadas: número da instância, triângulos e lugar. */
    const drawn = () => {
      const list: { instance: number; triangles: number; at: Vector3 }[] = [];
      for (let i = 0, found = 0; found < mesh.instanceCount; i++) {
        try {
          const range = mesh.getGeometryRangeAt(mesh.getGeometryIdAt(i))!;
          found++;
          if (!mesh.getVisibleAt(i)) continue;
          const matrix = new Matrix4();
          mesh.getMatrixAt(i, matrix);
          list.push({ instance: i, triangles: range.indexCount / 3, at: new Vector3().setFromMatrixPosition(matrix).multiplyScalar(1000).round().divideScalar(1000) });
        } catch {
          // Número livre: a peça já saiu.
        }
      }
      return list;
    };
    const numbers = (): number[] => entity.pickables.map((p) => p.userData.decoration as number);
    return { entity, mesh, ring, tick, drawn, numbers };
  };

  it('mostra repetidos, ignora ids desconhecidos e mantém os números do save', () => {
    const { entity, mesh, drawn, numbers } = setup();
    entity.sync([]);
    expect(mesh.visible).toBe(false);
    entity.sync([at('stones', 0), at('nave', 1), at('stones', 2), at('fence', 4)]);
    expect(numbers()).toEqual([0, 2, 3]);
    expect(drawn().map((d) => d.at.x)).toEqual([0, 2, 4]);
    expect(drawn()[0]!.at.y).toBeCloseTo(terrainHeight(0, -8));
    // Sai uma do meio: os números andam e as outras não são refeitas.
    const before = drawn();
    entity.sync([at('stones', 0), at('stones', 2), at('fence', 4)]);
    expect(numbers()).toEqual([0, 1, 2]);
    expect(drawn()).toEqual(before);
    entity.sync([at('stones', 2), at('fence', 4)]);
    expect(numbers()).toEqual([0, 1]);
    expect(drawn().map((d) => [d.instance, d.at.x])).toEqual([[1, 2], [2, 4]]);
  });

  it('mudar de lugar leva a mesma peça e não mexe nas outras', () => {
    const { entity, drawn } = setup();
    entity.sync([at('bench', 0), at('bench', 3), at('lamp', 5)]);
    const [first, , lamp] = drawn();
    entity.sync([at('bench', 0), at('bench', -6), at('lamp', 5)]);
    expect(drawn()).toEqual([first, { ...first!, instance: 1, at: new Vector3(-6, terrainHeight(-6, -8), -8) }, lamp]);
  });

  it('só a peça nova dá um pulinho, e não na chegada à vila', () => {
    const { entity, drawn, tick } = setup();
    const ground = terrainHeight(0, -8);
    entity.sync([at('stones', 0)]);
    tick(0.1);
    expect(drawn()[0]!.at.y).toBeCloseTo(ground);
    entity.sync([at('stones', 0), at('stones', 2)]);
    tick(0.1);
    expect(drawn()[0]!.at.y).toBeCloseTo(ground);
    expect(drawn()[1]!.at.y).toBeGreaterThan(ground + 0.05);
    for (let i = 0; i < 12; i++) tick(0.1);
    expect(drawn()[1]!.at.y).toBeCloseTo(ground);
  });

  it('a prévia flutua com o anel, e o anel recusado não depende só da cor', () => {
    const { entity, mesh, ring, tick, drawn, numbers } = setup();
    entity.sync([]);
    entity.preview({ ...at('garland', 1), ok: true });
    tick();
    expect([mesh.visible, ring.visible]).toEqual([true, true]);
    expect(drawn()[0]!.at.y).toBeGreaterThan(terrainHeight(1, -8) + 0.05);
    expect(numbers()).toEqual([]);
    expect(ring.material.uniforms.ok!.value).toBe(true);
    entity.preview({ ...at('garland', 2), ok: false });
    expect(ring.material.uniforms.ok!.value).toBe(false);
    expect(drawn()).toHaveLength(2);
    expect(ring.position.x).toBe(2);
    entity.preview({ ...at('stones', 2), ok: true });
    expect(drawn()).toHaveLength(1);
    entity.preview(null);
    expect([mesh.visible, ring.visible, drawn().length]).toEqual([false, false, 0]);
  });

  it('esconde a peça em mudança, que também deixa de receber toque', () => {
    const { entity, drawn } = setup();
    entity.sync([at('flag', 0), at('stones', 4)]);
    entity.hide(0);
    expect(drawn().map((d) => d.at.x)).toEqual([4]);
    const ray = new Raycaster(new Vector3(0, 20, -8), new Vector3(0, -1, 0));
    entity.object.updateMatrixWorld(true);
    expect(ray.intersectObjects(entity.pickables, false)).toEqual([]);
    entity.hide(null);
    expect(drawn()).toHaveLength(3);
    expect(ray.intersectObjects(entity.pickables, false)[0]!.object.userData.decoration).toBe(0);
  });

  it('o toque acerta a peça, com folga em volta das finas', () => {
    const { entity } = setup();
    const placed = DECORATIONS.map(({ id }, i) => at(id, (i % 5) * 6, Math.floor(i / 5) * 9, i * 0.8));
    entity.sync(placed);
    entity.object.updateMatrixWorld(true);
    const toCamera = new Vector3(0, Math.sin(CAMERA.elevation), Math.cos(CAMERA.elevation));
    const touch = (point: Vector3): number | undefined =>
      new Raycaster(point.clone().addScaledVector(toCamera, 50), toCamera.clone().negate()).intersectObjects(entity.pickables, false)[0]?.object.userData.decoration as number | undefined;
    placed.forEach((spot, i) => {
      const center = entity.pickables[i]!.getWorldPosition(new Vector3());
      expect(touch(center), spot.id).toBe(i);
    });
    const lamp = placed.findIndex((p) => p.id === 'lamp');
    const { u, v } = placed[lamp]!;
    expect(touch(new Vector3(u + 0.55, terrainHeight(u, v) + 0.6, v))).toBe(lamp);
    expect(touch(new Vector3(u + 2, terrainHeight(u, v) + 0.6, v))).toBeUndefined();
    // Entre duas vizinhas, ganha a que foi tocada em cheio, mesmo com a outra na frente.
    const pair = createDecorations();
    pair.sync([at('fence', 0, -8), at('flowerpot', 0.4, -7.3)]);
    pair.object.updateMatrixWorld(true);
    const hit = new Raycaster(new Vector3(-0.4, terrainHeight(0, -8) + 0.4, -8).addScaledVector(toCamera, 50), toCamera.clone().negate()).intersectObjects(pair.pickables, false);
    expect(hit[0]!.object.userData.decoration).toBe(0);
  });

  it('80 peças cabem em uma vila de celular', () => {
    const { entity, drawn, mesh } = setup();
    const amounts: Partial<Record<DecorationId, number>> = {
      fence: 24, flowerpot: 10, lamp: 8, stones: 7, topiary: 6, flowerbed: 4, bench: 4, buoys: 2, umbrella: 2, cherry: 2, palm: 1, picnic: 1, garland: 1, arch: 1, well: 1, fountain: 1, windmill: 1, bandstand: 1, carousel: 1, whale: 1, mermaid: 1,
    };
    const village = Object.entries(amounts).flatMap(([id, n]) => Array.from({ length: n }, (_, i) => at(id, i)));
    expect(village).toHaveLength(DECORATING.max);
    entity.sync(village);
    // Um desenho só, mais o da sombra.
    expect(entity.object.children.filter((c) => (c as Mesh).isMesh && c.visible)).toEqual([mesh]);
    expect(drawn().reduce((sum, d) => sum + d.triangles, 0)).toBeLessThanOrEqual(45_000);
  });
});
