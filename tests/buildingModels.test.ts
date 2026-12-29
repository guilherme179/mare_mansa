import { Group, Mesh, Raycaster, Vector3, type Box3 } from 'three';
import { describe, expect, it } from 'vitest';
import { AREAS } from '../src/config/areas';
import { MAX_BUILDING_LEVEL } from '../src/config/buildingLevels';
import { CAMERA } from '../src/config/camera';
import { LAYOUT } from '../src/config/world';
import { BUILDINGS, type BuildingId } from '../src/data/buildings';
import { createBuildingModel } from '../src/entities/buildingModels';
import { createLots, type LotView } from '../src/entities/Lots';

const LEVELS = Array.from({ length: MAX_BUILDING_LEVEL }, (_, i) => i + 1);
/** Área do terreno que qualquer construção pode ocupar, no plano dela (z cresce para a frente). */
const AREA = { minX: -2.3, maxX: 2.6, minZ: -1.5, maxZ: 2.05 };
/** Quem passa na frente tem uns 1,7 de altura: até ali, só o que já existia no nível 1 passa deste limite. */
const HEAD = 1.75;
const FRONT = 1.6;

const triangles = (mesh: Mesh): number => mesh.geometry.index!.count / 3;
const bounds = (mesh: Mesh): Box3 => {
  mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox!;
};
const lowFront = (mesh: Mesh): number => {
  const p = mesh.geometry.getAttribute('position');
  let front = -Infinity;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < HEAD) front = Math.max(front, p.getZ(i));
  return front;
};

describe('modelos das construções', () => {
  for (const { id } of BUILDINGS) {
    const models = LEVELS.map((level) => createBuildingModel(id, level));

    it(`${id}: cada nível é diferente do anterior e o último é o mais alto`, () => {
      for (let i = 1; i < models.length; i++) {
        const [a, b] = [models[i - 1]!, models[i]!].map((m) => m.geometry.getAttribute('position').array);
        expect(b, `nível ${i + 1}`).not.toEqual(a);
      }
      expect(bounds(models.at(-1)!).max.y).toBeGreaterThan(bounds(models[0]!).max.y + 1);
    });

    it(`${id}: respeita o orçamento de triângulos`, () => {
      const base = triangles(models[0]!);
      LEVELS.forEach((level, i) => {
        expect(triangles(models[i]!), `nível ${level}`).toBeLessThanOrEqual(Math.min(9000, base * 2));
        const scaffold = triangles(createBuildingModel(id, level, true)) - triangles(models[i]!);
        expect(scaffold, `andaime ${level}`).toBeGreaterThan(0);
        expect(scaffold, `andaime ${level}`).toBeLessThanOrEqual(1500);
      });
    });

    it(`${id}: cabe no terreno, também em reforma`, () => {
      const front = Math.max(FRONT, lowFront(models[0]!));
      for (const level of LEVELS) {
        for (const renovating of [false, true]) {
          const model = createBuildingModel(id, level, renovating);
          const { min, max } = bounds(model);
          expect(min.x).toBeGreaterThan(AREA.minX);
          expect(max.x).toBeLessThan(AREA.maxX);
          expect(min.z).toBeGreaterThan(AREA.minZ);
          expect(max.z).toBeLessThan(AREA.maxZ);
          expect(lowFront(model)).toBeLessThanOrEqual(front + (renovating ? 0.05 : 0));
        }
      }
    });
  }

  it('as áreas de dois terrenos nunca se encontram', () => {
    const corners = LAYOUT.lots.map(({ u, v, rotation }) => {
      const [cos, sin] = [Math.cos(rotation), Math.sin(rotation)];
      const at = (x: number, z: number) => [u + x * cos + z * sin, v - x * sin + z * cos] as const;
      return { axes: [[cos, -sin], [sin, cos]] as const, points: [AREA.minX, AREA.maxX].flatMap((x) => [at(x, AREA.minZ), at(x, AREA.maxZ)]) };
    });
    corners.forEach((a, i) => {
      for (const b of corners.slice(i + 1)) {
        // Existe um eixo que separa os dois retângulos.
        const apart = [...a.axes, ...b.axes].some(([ax, az]) => {
          const [p, q] = [a, b].map((c) => c.points.map(([u, v]) => u * ax + v * az)) as [number[], number[]];
          return Math.max(...p) < Math.min(...q) || Math.max(...q) < Math.min(...p);
        });
        expect(apart).toBe(true);
      }
    });
  });
});

describe('terrenos', () => {
  const view = (over: Partial<LotView> = {}): LotView => ({ lotId: 'centro', buildingId: 'inn', status: 'idle', level: 1, renovating: false, ...over });
  const setup = () => {
    const lots = createLots();
    const index = lots.pickables.findIndex((p) => p.userData.lotId === 'centro');
    const hit = lots.pickables[index]!;
    // O conteúdo do terreno é o grupo ao lado do volume de clique.
    const content = hit.parent!.children.find((c) => c instanceof Group)!;
    return { lots, hit, content, mesh: () => content.children[0] as Mesh };
  };

  it('mostra o nível certo, e o andaime durante a reforma', () => {
    const { lots, content, mesh } = setup();
    for (const level of LEVELS) {
      for (const renovating of [false, true]) {
        lots.sync([view({ level, renovating })]);
        expect(content.children).toHaveLength(1);
        expect(triangles(mesh())).toBe(triangles(createBuildingModel('inn', level, renovating)));
      }
    }
    lots.sync([view({ status: 'building' })]);
    expect(mesh().name).toBe('site');
    lots.sync([]);
    expect(mesh().name).toBe('lot-sign');
  });

  it('só recria a malha quando construção, nível ou reforma mudam', () => {
    const { lots, mesh } = setup();
    lots.sync([view()]);
    const first = mesh();
    for (const status of ['working', 'ready', 'idle'] as const) lots.sync([view({ status })]);
    expect(mesh()).toBe(first);
    lots.sync([view({ renovating: true })]);
    const second = mesh();
    expect(second).not.toBe(first);
    lots.sync([view({ renovating: true, status: 'ready' })]);
    expect(mesh()).toBe(second);
    lots.sync([view({ level: 2 })]);
    expect(mesh()).not.toBe(second);
  });

  it('comemora só quando o nível sobe diante do jogador', () => {
    const { lots, content } = setup();
    const confetti = lots.object.getObjectByName('confetti')!;
    const step = (views: LotView[]): boolean => {
      lots.sync(views);
      lots.update!(0.1, 1);
      return confetti.visible && content.position.y > 0;
    };
    expect(step([view({ level: 3 })])).toBe(false);
    expect(step([view({ level: 3, renovating: true })])).toBe(false);
    expect(step([view({ level: 4 })])).toBe(true);
    for (let i = 0; i < 20; i++) lots.update!(0.1, 1);
    expect(confetti.visible).toBe(false);
    expect(content.position.y).toBe(0);
    expect(content.scale.toArray()).toEqual([1, 1, 1]);
    // Outra construção no lugar não é subida de nível.
    expect(step([view({ buildingId: 'market', level: 1 })])).toBe(false);
    expect(step([view({ buildingId: 'inn', level: 2 })])).toBe(false);
  });

  it('no nível máximo, a bolinha flutua acima do telhado e o clique não rouba o vizinho', () => {
    const lots = createLots();
    lots.setOpenAreas(AREAS.map((a) => a.id));
    const toCamera = new Vector3(0, Math.sin(CAMERA.elevation), Math.cos(CAMERA.elevation));
    for (const { id } of BUILDINGS) {
      lots.sync(LAYOUT.lots.map((lot) => view({ lotId: lot.id, buildingId: id as BuildingId, status: 'ready', level: MAX_BUILDING_LEVEL })));
      lots.update!(0.1, 0);
      lots.object.updateMatrixWorld(true);
      const top = bounds(createBuildingModel(id, MAX_BUILDING_LEVEL)).max.y;
      for (const hit of lots.pickables) {
        const bubble = hit.parent!.children.find((c) => c instanceof Mesh && c.geometry.type === 'SphereGeometry' && c.visible)!;
        expect(bubble.position.y).toBeGreaterThan(top + 0.3);
        // Um toque no meio da fachada, no pé e no telhado cai no próprio terreno.
        for (const y of [0.4, 1.3, 2.4]) {
          const point = hit.parent!.localToWorld(new Vector3(0, y, 1.1));
          const ray = new Raycaster(point.clone().addScaledVector(toCamera, 50), toCamera.clone().negate());
          expect(ray.intersectObjects(lots.pickables, false)[0]?.object.userData.lotId, `${id} ${y}`).toBe(hit.userData.lotId);
        }
      }
    }
  });
});
