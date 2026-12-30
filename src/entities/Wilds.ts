import { BoxGeometry, BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, Vector3, type Object3D } from 'three';
import { CAMERA } from '../config/camera';
import { areaAt, AREAS, type AreaDefinition, type AreaId } from '../config/areas';
import { SCENERY } from '../config/scenery';
import { LAYOUT } from '../config/world';
import { createRandom } from '../core/random';
import { distanceToPaths, shoreDistance, terrainHeight } from '../world/terrain';
import type { Entity } from './Entity';
import { areaSignModel, heroModel, wildMaterial, wildModel, type PlantKind, type WildModel } from './wildModels';

export interface AreaView {
  id: AreaId;
  /** Quanto do mato já saiu, de 0 a 1. Só passa de 0 depois de paga. */
  cleared: number;
  open: boolean;
}

export interface WildsEntity extends Entity {
  /** Chamado duas vezes por segundo: só mexe na cena quando algo muda. */
  sync(views: readonly AreaView[]): void;
  /** Volumes invisíveis para clique; `userData.areaId` identifica a área. Somem quando ela abre. */
  readonly pickables: Object3D[];
}

/** O que cresce em cada área e quanto. `low` é o que fecha a beira da mata, na altura dos olhos. */
const FLORA: Record<AreaId, { seed: number; tall: readonly (readonly [PlantKind, number])[]; low: readonly (readonly [PlantKind, number])[] }> = {
  enseada: { seed: 11, tall: [['palm', 5], ['tree', 2], ['paleTree', 2], ['goldTree', 0.7]], low: [['fern', 5], ['bush', 3], ['bloomBush', 2], ['rock', 0.7]] },
  bosque: { seed: 23, tall: [['tree', 4], ['paleTree', 3], ['pinkTree', 1.2], ['goldTree', 0.8], ['pine', 3]], low: [['bush', 4], ['bloomBush', 3], ['fern', 3], ['rock', 0.7]] },
  mirante: { seed: 37, tall: [['pine', 7], ['tree', 1.6], ['paleTree', 1.4], ['goldTree', 0.6]], low: [['bush', 4], ['fern', 2.5], ['bloomBush', 1.5], ['rock', 2]] },
};

/** Raio da copa com tamanho 1, para nada passar da borda da área. */
const REACH: Record<PlantKind, number> = { tree: 1.45, paleTree: 1.45, goldTree: 1.45, pinkTree: 1.45, pine: 1.1, palm: 2.2, bush: 1.1, bloomBush: 1.1, fern: 1.1, rock: 1.2 };

const FOREST = {
  /** Distância entre árvores e, no mato baixo, até a árvore e a moita mais próximas. */
  tallGap: 3.4,
  lowGap: 1.8,
  /** Até onde da beira o mato baixo cresce cheio; mais para dentro a copa já esconde tudo. */
  fringe: 2.4,
  inner: 0.1,
  /** Fração da limpeza que uma planta leva para encolher. */
  shrink: 0.07,
  /** Mudança mínima de `cleared` que vale refazer a malha. */
  step: 1 / 400,
} as const;

interface Piece {
  model: BufferGeometry;
  /** Lugar na vila e altura do chão. */
  u: number;
  v: number;
  y: number;
  size: number;
  turn: number;
  tint: Color;
  /** Inteira, para a sombra de quem fica sozinho sair redonda; as outras só têm as faces que a câmera vê. */
  whole?: true;
  /** Tamanho, de 0 a 1, conforme a limpeza. */
  shown(cleared: number, open: boolean): number;
}

const PLAIN = new Color(1, 1, 1);

/** Direção da câmera no plano da vila. Ela nunca gira, então metade de cada copa jamais aparece. */
const TO_CAMERA = new Vector3(0, Math.sin(CAMERA.elevation), Math.cos(CAMERA.elevation));

/** Índices das faces viradas para a câmera, com a planta já girada. */
function visibleFaces(model: BufferGeometry, turn: number): number[] {
  const view = TO_CAMERA.clone().applyAxisAngle(new Vector3(0, 1, 0), -turn);
  const [p, index] = [model.getAttribute('position'), model.index!];
  const kept: number[] = [];
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < index.count; i += 3) {
    const face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)] as const;
    a.fromBufferAttribute(p, face[0]);
    b.fromBufferAttribute(p, face[1]).sub(a);
    c.fromBufferAttribute(p, face[2]).sub(a);
    if (b.cross(c).dot(view) > 0) kept.push(...face);
  }
  return kept;
}

const ramp = (from: number, to: number, x: number): number => Math.min(1, Math.max(0, (x - from) / (to - from)));

function pick<T>(list: readonly (readonly [T, number])[], random: () => number): T {
  let at = random() * list.reduce((sum, [, weight]) => sum + weight, 0);
  return (list.find(([, weight]) => (at -= weight) < 0) ?? list[0]!)[0];
}

/** Sorteia a mata: árvores bem juntas e, na beira, moitas e samambaias. */
function forest(area: AreaDefinition & { id: AreaId }, model: (id: WildModel) => BufferGeometry): Piece[] {
  const { id, land, border, sign } = area;
  const { seed, tall, low } = FLORA[id];
  const random = createRandom(seed);
  const placed: { u: number; v: number; kind: PlantKind; size: number; low: boolean }[] = [];
  const toBorder = (u: number, v: number): number => Math.abs((border.axis === 'u' ? u : v) - border.at);

  /** As contas mais baratas primeiro: a maioria dos sorteios cai em lugar ocupado. */
  const fits = (u: number, v: number, reach: number, shore: number, gap: number): boolean =>
    areaAt(u - reach, v) === id && areaAt(u + reach, v) === id && toBorder(u, v) > reach
    && placed.every((p) => Math.hypot(u - p.u, v - p.v) > gap)
    && Math.hypot(u - sign.u, v - sign.v) > reach + 0.9
    && SCENERY[id].blocks.every(([bu, bv, r]) => Math.hypot(u - bu, v - bv) > r + reach * 0.55)
    && shoreDistance(u, v) > shore
    && distanceToPaths(u, v, LAYOUT.paths) > reach + 0.7;

  const scatter = (kinds: typeof tall, tries: number, isLow: boolean): void => {
    for (let i = 0; i < tries; i++) {
      const [u, v] = [land.u + (random() * 2 - 1) * land.halfU, land.v + (random() * 2 - 1) * land.halfV];
      const kind = pick(kinds, random);
      const size = isLow ? 0.95 + random() * 0.5 : 1.25 + random() * 0.45;
      const reach = REACH[kind] * size;
      // Coqueiro e samambaia vão até a areia; o resto fica na terra.
      const shore = kind === 'palm' ? reach * 1.1 + 0.5 : Math.max(reach + 0.35, isLow ? 1.7 : 2.1);
      if (!fits(u, v, reach, shore, isLow ? FOREST.lowGap : FOREST.tallGap)) continue;
      const edge = Math.min(toBorder(u, v), shoreDistance(u, v) - 1.4);
      if (isLow && edge > FOREST.fringe && random() > FOREST.inner) continue;
      placed.push({ u, v, kind, size, low: isLow });
    }
  };
  scatter(tall, 5000, false);
  scatter(low, 3000, true);

  // A limpeza entra pela trilha e se abre para os lados.
  const trails = LAYOUT.areaPaths[id];
  const gate = trails[0]!.points[0]!;
  const far = placed.map((p) => Math.hypot(p.u - gate[0], p.v - gate[1]) + distanceToPaths(p.u, p.v, trails) * 0.6);
  const farthest = Math.max(...far);
  return placed.flatMap(({ u, v, kind, size, low: isLow }, i): Piece[] => {
    const at = (far[i]! / farthest) * 0.8 + random() * 0.1;
    const tone = 0.9 + random() * 0.2;
    const warm = 0.94 + random() * 0.14;
    const spot = { u, v, y: terrainHeight(u, v) - 0.05, turn: random() * Math.PI * 2 };
    const plant: Piece = {
      ...spot, model: model(kind), size, tint: new Color(tone * warm, tone, tone * 0.96),
      shown: (c, open) => (open ? 0 : 1 - ramp(at, at + FOREST.shrink, c) ** 1.5),
    };
    if (isLow) return [plant];
    // O toco fica um tempo e também sai antes do fim.
    const gone = Math.min(0.96, at + 0.22 + random() * 0.3);
    return [plant, {
      ...spot, model: model('stump'), size: 0.85 + size * 0.2, tint: PLAIN,
      shown: (c, open) => (open ? 0 : ramp(at, at + 0.02, c) * (1 - ramp(gone, gone + 0.03, c))),
    }];
  });
}

/** Tudo de uma área em uma malha só: mover ou sumir uma planta reescreve só os vértices dela. */
class AreaMesh {
  readonly mesh: Mesh<BufferGeometry>;
  private readonly parts: { piece: Piece; from: number; base: Float32Array; index: number[]; size: number }[] = [];

  constructor(name: string, pieces: readonly Piece[]) {
    const vertices = pieces.reduce((sum, { model }) => sum + model.getAttribute('position').count, 0);
    const geometry = new BufferGeometry();
    for (const key of ['position', 'normal', 'color']) geometry.setAttribute(key, new BufferAttribute(new Float32Array(vertices * 3), 3));
    const [position, normal, color] = ['position', 'normal', 'color'].map((key) => geometry.getAttribute(key).array as Float32Array) as [Float32Array, Float32Array, Float32Array];
    let from = 0;
    for (const piece of pieces) {
      const { model, u, v, y, size, turn, tint } = piece;
      const read = (key: string): Float32Array => model.getAttribute(key).array as Float32Array;
      const [p, n, c] = [read('position'), read('normal'), read('color')];
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      const base = new Float32Array(p.length);
      for (let i = 0; i < p.length; i += 3) {
        const at = from * 3 + i;
        base.set([(p[i]! * cos + p[i + 2]! * sin) * size, p[i + 1]! * size, (p[i + 2]! * cos - p[i]! * sin) * size], i);
        position.set([u + base[i]!, y + base[i + 1]!, v + base[i + 2]!], at);
        normal.set([n[i]! * cos + n[i + 2]! * sin, n[i + 1]!, n[i + 2]! * cos - n[i]! * sin], at);
        color.set([c[i]! * tint.r, c[i + 1]! * tint.g, c[i + 2]! * tint.b], at);
      }
      this.parts.push({ piece, from, base, index: (piece.whole ? Array.from(model.index!.array) : visibleFaces(model, turn)).map((k) => k + from), size: 1 });
      from += p.length / 3;
    }
    geometry.setIndex(this.parts.flatMap((p) => p.index));
    // Com tudo no tamanho cheio: vale para qualquer momento da limpeza.
    geometry.computeBoundingSphere();
    this.mesh = new Mesh(geometry, wildMaterial);
    this.mesh.name = name;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }

  update(cleared: number, open: boolean): void {
    const { geometry } = this.mesh;
    const position = geometry.getAttribute('position') as BufferAttribute;
    const index = geometry.index!;
    let end = 0;
    for (const part of this.parts) {
      const size = part.piece.shown(cleared, open);
      if (size > 0) {
        index.array.set(part.index, end);
        end += part.index.length;
        if (size !== part.size) {
          const { base, piece: { u, v, y } } = part;
          for (let i = 0; i < base.length; i += 3) {
            position.setXYZ(part.from + i / 3, u + base[i]! * size, y + base[i + 1]! * size, v + base[i + 2]! * size);
          }
          position.needsUpdate = true;
          part.size = size;
        }
      }
    }
    geometry.setDrawRange(0, end);
    index.needsUpdate = true;
  }
}

/** Para onde aponta a seta de cada placa: a mata fica para lá. */
const ARROWS: Record<AreaId, number> = { enseada: Math.PI, bosque: Math.PI / 2, mirante: 0 };

/** Áreas novas da ilha: a mata fechada com a placa e, depois de aberta, o cenário de cada uma. */
export function createWilds(): WildsEntity {
  const group = new Group();
  const hidden = new MeshBasicMaterial({ visible: false });
  const cache = new Map<WildModel, BufferGeometry>();
  const model = (id: WildModel): BufferGeometry => {
    if (!cache.has(id)) cache.set(id, wildModel(id));
    return cache.get(id)!;
  };
  const areas = AREAS.map((area) => {
    const { id, sign } = area;
    const wild = new AreaMesh(`wilds-${id}`, [
      // A atração já vem no lugar, com a altura do chão.
      { model: heroModel(id), u: 0, v: 0, y: 0, size: 1, turn: 0, tint: PLAIN, shown: () => 1 },
      ...[...SCENERY[id].trees, ...SCENERY[id].rocks.map(([u, v, turn, size]) => [u, v, 'rock', turn, size] as const)].map(([u, v, kind, turn, size]): Piece => ({
        model: model(kind), u, v, y: terrainHeight(u, v) - 0.05, size, turn, tint: PLAIN, whole: true, shown: () => 1,
      })),
      { model: areaSignModel(ARROWS[id]), ...sign, y: terrainHeight(sign.u, sign.v), size: 1, turn: sign.rotation, tint: PLAIN, shown: (_c, open) => (open ? 0 : 1) },
      ...SCENERY[id].logs.map(([u, v, turn], i): Piece => ({
        model: model('logs'), u, v, y: terrainHeight(u, v) - 0.05, size: 0.85, turn, tint: PLAIN,
        shown: (c, open) => (open ? 0 : ramp(0.12 + i * 0.22, 0.16 + i * 0.22, c) * (1 - ramp(0.95, 0.99, c))),
      })),
      ...forest(area, model),
    ]);
    const hit = new Mesh(new BoxGeometry(2.3, 2.4, 1.6), hidden);
    hit.position.set(sign.u, terrainHeight(sign.u, sign.v) + 1.2, sign.v);
    hit.rotation.y = sign.rotation;
    hit.userData.areaId = id;
    group.add(wild.mesh, hit);
    return { id, wild, hit, cleared: NaN, open: false };
  });
  return {
    object: group,
    pickables: areas.map((a) => a.hit),
    sync(views) {
      for (const area of areas) {
        const view = views.find((v) => v.id === area.id);
        const [cleared, open] = [view?.cleared ?? 0, !!view?.open];
        if (open === area.open && (open || Math.abs(cleared - area.cleared) < FOREST.step)) continue;
        Object.assign(area, { cleared, open });
        area.wild.update(cleared, open);
        if (open) area.hit.layers.disable(0);
        else area.hit.layers.enable(0);
      }
    },
  };
}
