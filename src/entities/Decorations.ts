import {
  BatchedMesh,
  Box3,
  Color,
  DoubleSide,
  GreaterDepth,
  Group,
  Matrix4,
  Mesh,
  Object3D,
  PlaneGeometry,
  Quaternion,
  Ray,
  ShaderMaterial,
  Vector3,
  type BufferGeometry,
} from 'three';
import { DECORATING, decorationById } from '../config/decorations';
import { vertexMaterial } from '../render/ShapeBuilder';
import { terrainHeight } from '../world/terrain';
import { decorationModel, type DecorationPose } from './decorationModels';
import type { Entity } from './Entity';

export interface DecorationSpot {
  id: string;
  u: number;
  v: number;
  rotation: number;
}

export interface DecorationsEntity extends Entity {
  /** Na ordem do save. Ids desconhecidos são ignorados sem mudar o número dos outros. */
  sync(placed: readonly DecorationSpot[]): void;
  /** Peça sendo posicionada: aparece no lugar com um anel no chão, verde se pode e vermelho se não; null some com ela. */
  preview(piece: (DecorationSpot & { ok: boolean }) | null): void;
  /** Esconde uma peça já colocada enquanto o jogador a muda de lugar; null mostra todas. */
  hide(index: number | null): void;
  /** Volumes invisíveis para toque; `userData.decoration` é o número da peça em `sync`. */
  readonly pickables: Object3D[];
}

/** Altura até onde a peça precisa respeitar os `feet`; acima dela ficam copas, toldos e telhados. */
export const HEADROOM = 1.7;

type Feet = readonly (readonly [number, number, number])[];

interface HitZone {
  /** Ponto da peça que sempre responde ao toque. */
  anchor: Vector3;
  /** Do tamanho da peça. */
  tight: Box3[];
  /** Com folga para o dedo. */
  loose: Box3[];
}

interface Kind {
  body: number;
  moving?: { geometry: number; pose: DecorationPose };
  zone: HitZone;
}

interface Piece extends DecorationSpot {
  kind: Kind;
  /** Números na malha: o corpo e, se houver, a parte que se mexe. */
  parts: number[];
  frame: Matrix4;
  /** De 1 a 0 enquanto dura o pulinho de peça nova. */
  pop: number;
}

const grow = (box: Box3, side: number, height: number): Box3 => {
  const size = box.getSize(new Vector3());
  const extra = new Vector3(Math.max(0, side - size.x), Math.max(0, height - size.y), Math.max(0, side - size.z)).divideScalar(2);
  return box.clone().expandByVector(extra);
};

/** Uma caixa por apoio separado e outra para o alto: o vão do arco e do varal não recebe toque. */
function hitZone(geometries: readonly BufferGeometry[], feet: Feet): HitZone {
  const apart = feet.length > 1 && feet.every(([x, z, r], i) => i === 0 || Math.hypot(x - feet[i - 1]![0], z - feet[i - 1]![1]) - r - feet[i - 1]![2] > 1);
  const low = (apart ? feet : feet.slice(0, 1)).map(() => new Box3());
  const high = new Box3();
  const point = new Vector3();
  for (const g of geometries) {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i);
      const nearest = apart ? feet.reduce((best, [x], k) => (Math.abs(point.x - x) < Math.abs(point.x - feet[best]![0]) ? k : best), 0) : 0;
      (point.y > HEADROOM ? high : low[nearest]!).expandByPoint(point);
    }
  }
  const tight = low.map((box) => grow(box, 0.5, 0.5));
  const loose = low.map((box) => grow(box, 1.3, 1.1));
  if (!high.isEmpty()) {
    tight.push(grow(high, 0.4, 0.2));
    loose.push(grow(high, 0.9, 0.5));
  }
  return { anchor: (apart ? high : tight[0]!).getCenter(new Vector3()), tight, loose };
}

/** Quanto a folga perde para o que está logo atrás: quem foi tocado em cheio ganha. */
const LOOSE_PENALTY = 2;

/** Volume de toque sem malha: testa as caixas direto, e não custa nada para desenhar. */
class HitVolume extends Object3D {
  constructor(public zone: HitZone) {
    super();
  }

  override raycast(...[raycaster, hits]: Parameters<Object3D['raycast']>): void {
    const ray = new Ray().copy(raycaster.ray).applyMatrix4(new Matrix4().copy(this.matrixWorld).invert());
    // As caixas contam do pé da peça; este objeto fica no `anchor`.
    ray.origin.add(this.zone.anchor);
    const nearest = (boxes: readonly Box3[]): number =>
      Math.min(...boxes.map((box) => ray.intersectBox(box, new Vector3())?.distanceTo(ray.origin) ?? Infinity));
    const exact = nearest(this.zone.tight);
    const distance = exact < Infinity ? exact : nearest(this.zone.loose) + LOOSE_PENALTY;
    if (distance < Infinity) hits.push({ distance, point: raycaster.ray.at(distance, new Vector3()), object: this });
  }
}

/** Marca no chão em volta dos apoios: anel cheio se pode, tracejado e com listras se não. */
function createRing(): { mesh: Mesh; show(spot: DecorationSpot & { ok: boolean }, feet: Feet): void } {
  const FEET = 3;
  const uniforms = {
    feet: { value: Array.from({ length: FEET }, () => new Vector3()) },
    color: { value: new Color() },
    ok: { value: true },
    strength: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 at;
      void main() {
        at = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 feet[${FEET}];
      uniform vec3 color;
      uniform bool ok;
      uniform float strength;
      varying vec2 at;
      void main() {
        float d = 1000.0, along = 0.0;
        for (int i = 0; i < ${FEET}; i++) {
          vec2 p = at - feet[i].xy;
          float edge = length(p) - feet[i].z;
          if (feet[i].z <= 0.0 || edge >= d) continue;
          d = edge;
          // Traços do mesmo tamanho em qualquer raio.
          along = atan(p.y, p.x) / 6.28318 * max(5.0, floor(feet[i].z * 6.28318 / 0.42));
        }
        float w = 0.012;
        float ring = 1.0 - smoothstep(0.07 - w, 0.07 + w, abs(d));
        float border = 1.0 - smoothstep(0.115 - w, 0.115 + w, abs(d));
        float fill = 1.0 - smoothstep(-w, w, d);
        if (ok) fill *= 0.45;
        else {
          float dash = smoothstep(0.0, 0.06, 0.32 - abs(fract(along) - 0.5));
          ring *= dash;
          border *= dash;
          fill *= mix(0.15, 0.6, smoothstep(0.0, 0.08, 0.25 - abs(fract((at.x + at.y) * 2.4) - 0.5)));
        }
        float alpha = max(border, fill);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(mix(color, vec3(1.0, 0.95, 0.82), max(0.0, border - ring)), alpha * strength);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1, 20, 12).rotateX(-Math.PI / 2), material);
  mesh.name = 'ring';
  mesh.visible = mesh.frustumCulled = false;
  // Atrás de uma casa ou da própria peça, a marca ainda aparece, bem fraquinha.
  const behind = new Mesh(mesh.geometry, material.clone());
  behind.material.depthFunc = GreaterDepth;
  behind.material.uniforms = { ...uniforms, strength: { value: 0.35 } };
  behind.frustumCulled = false;
  mesh.add(behind);
  const grid = (mesh.geometry as BufferGeometry).getAttribute('position').clone();
  return {
    mesh,
    show({ u, v, rotation, ok }, feet) {
      const margin = 0.2;
      uniforms.feet.value.forEach((foot, i) => {
        const [x, z, r] = feet[i] ?? [0, 0, -margin];
        foot.set(x, z, r + margin);
      });
      uniforms.ok.value = ok;
      uniforms.color.value.set(ok ? 0x2fc46b : 0xe2382c);
      const reach = (axis: 0 | 1): number => 2 * Math.max(...feet.map((f) => Math.abs(f[axis]) + f[2] + margin + 0.15));
      const [w, d] = [reach(0), reach(1)];
      const [cos, sin] = [Math.cos(rotation), Math.sin(rotation)];
      const p = mesh.geometry.getAttribute('position');
      const base = terrainHeight(u, v);
      // A marca acompanha as ondulações do terreno.
      for (let i = 0; i < p.count; i++) {
        const [x, z] = [grid.getX(i) * w, grid.getZ(i) * d];
        p.setXYZ(i, x, terrainHeight(u + x * cos + z * sin, v - x * sin + z * cos) - base + 0.07, z);
      }
      p.needsUpdate = true;
      mesh.position.set(u, base, v);
      mesh.rotation.y = rotation;
      mesh.visible = true;
    },
  };
}

const same = (a: DecorationSpot, b: DecorationSpot): boolean => a.id === b.id && a.u === b.u && a.v === b.v && a.rotation === b.rotation;

export function createDecorations(): DecorationsEntity {
  const group = new Group();
  const material = vertexMaterial.clone();
  material.side = DoubleSide;
  // Tudo em um desenho só, também o que se mexe: corpo e parte móvel de cada peça, mais a prévia.
  const mesh = new BatchedMesh((DECORATING.max + 1) * 2, 1, 1, material);
  mesh.name = 'decorations';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.sortObjects = mesh.frustumCulled = mesh.visible = false;
  const ring = createRing();
  group.add(mesh, ring.mesh);

  /** Copia a geometria para a malha, que cresce conforme aparecem tipos novos. */
  const load = (g: BufferGeometry): number => {
    const [vertices, indices] = [g.getAttribute('position').count, g.index!.count];
    const used = [mesh.geometry.getAttribute('position')?.count ?? 0, mesh.geometry.index?.count ?? 0] as const;
    if (mesh.unusedVertexCount < vertices || mesh.unusedIndexCount < indices) mesh.setGeometrySize(used[0] + vertices, used[1] + indices);
    return mesh.addGeometry(g);
  };
  const part = new Object3D();
  const poseOf = (pose: DecorationPose, time: number): Matrix4 => {
    part.position.setScalar(0);
    part.rotation.set(0, 0, 0);
    part.scale.setScalar(1);
    pose(part, time);
    part.updateMatrix();
    return part.matrix;
  };
  const kinds = new Map<string, Kind | null>();
  const kindOf = (id: string): Kind | null => {
    const known = kinds.get(id);
    if (known !== undefined) return known;
    const model = decorationModel(id);
    let kind: Kind | null = null;
    if (model) {
      const { body, moving } = model;
      const geometries = [body];
      if (moving) geometries.push(moving.geometry.clone().applyMatrix4(poseOf(moving.pose, 0)));
      kind = {
        body: load(body),
        ...(moving && { moving: { geometry: load(moving.geometry), pose: moving.pose } }),
        zone: hitZone(geometries, decorationById(id)!.feet),
      };
    }
    kinds.set(id, kind);
    return kind;
  };

  const matrix = new Matrix4();
  const lift = new Matrix4();
  const position = new Vector3();
  const rotation = new Quaternion();
  const size = new Vector3(1, 1, 1);

  const create = (spot: DecorationSpot, kind: Kind, pop: number): Piece => {
    if (mesh.instanceCount + 2 > mesh.maxInstanceCount) mesh.setInstanceCount(mesh.maxInstanceCount * 2);
    const parts = [mesh.addInstance(kind.body)];
    if (kind.moving) parts.push(mesh.addInstance(kind.moving.geometry));
    return move({ ...spot, kind, parts, frame: new Matrix4(), pop }, spot);
  };
  const move = (piece: Piece, { u, v, rotation: turn }: DecorationSpot): Piece => {
    Object.assign(piece, { u, v, rotation: turn });
    piece.frame.makeRotationY(turn).setPosition(u, terrainHeight(u, v), v);
    draw(piece);
    return piece;
  };
  /** `up` e `stretch` levantam e esticam a peça sem tirá-la do lugar. */
  const draw = (piece: Piece, up = 0, stretch = 1): void => {
    const wide = 1 / Math.sqrt(stretch);
    lift.compose(position.set(0, up, 0), rotation.identity(), size.set(wide, stretch, wide));
    lift.premultiply(piece.frame);
    mesh.setMatrixAt(piece.parts[0]!, lift);
    if (!piece.kind.moving) return;
    mesh.setMatrixAt(piece.parts[1]!, matrix.multiplyMatrices(lift, poseOf(piece.kind.moving.pose, clock)));
  };
  const remove = (piece: Piece): void => piece.parts.forEach((i) => mesh.deleteInstance(i));

  /** Na ordem do save; null onde o id é desconhecido. */
  let pieces: (Piece | null)[] = [];
  let shown: readonly DecorationSpot[] = [];
  let ghost: Piece | null = null;
  let hidden: number | null = null;
  let synced = false;
  let clock = 0;
  const pickables: HitVolume[] = [];

  const refreshVisibility = (): void => {
    pieces.forEach((piece, i) => piece?.parts.forEach((p) => mesh.setVisibleAt(p, i !== hidden)));
    for (const hit of pickables) hit.layers.mask = hit.userData.decoration === hidden ? 0 : 1;
    mesh.visible = !!ghost || pieces.some(Boolean);
  };
  const refreshPickables = (): void => {
    const present = pieces.flatMap((piece, index) => (piece ? [{ piece, index }] : []));
    while (pickables.length > present.length) group.remove(pickables.pop()!);
    present.forEach(({ piece, index }, i) => {
      const hit = (pickables[i] ??= new HitVolume(piece.kind.zone));
      hit.zone = piece.kind.zone;
      hit.userData.decoration = index;
      hit.rotation.y = piece.rotation;
      hit.position.copy(piece.kind.zone.anchor).applyMatrix4(piece.frame);
      group.add(hit);
    });
  };

  return {
    object: group,
    pickables,
    sync(placed) {
      if (synced && placed.length === shown.length && placed.every((spot, i) => same(spot, shown[i]!))) return;
      const free = new Set(pieces.filter((p) => p !== null));
      const take = (match: (p: Piece) => boolean): Piece | null => {
        for (const piece of free) {
          if (!match(piece)) continue;
          free.delete(piece);
          return piece;
        }
        return null;
      };
      // Primeiro quem não saiu do lugar; o que sobrar do mesmo tipo mudou de lugar, e só o resto é novo.
      const next = placed.map((spot) => take((p) => same(p, spot)));
      pieces = placed.map((spot, i) => {
        if (next[i]) return next[i];
        const moved = take((p) => p.id === spot.id);
        if (moved) return move(moved, spot);
        const kind = kindOf(spot.id);
        return kind && create(spot, kind, synced ? 1 : 0);
      });
      free.forEach(remove);
      shown = placed.map((spot) => ({ ...spot }));
      synced = true;
      refreshPickables();
      refreshVisibility();
    },
    preview(piece) {
      const kind = piece && kindOf(piece.id);
      if (ghost && ghost.id !== piece?.id) {
        remove(ghost);
        ghost = null;
      }
      ring.mesh.visible = false;
      if (piece && kind) {
        ghost = ghost ? move(ghost, piece) : create(piece, kind, 0);
        ring.show(piece, decorationById(piece.id)!.feet);
      }
      mesh.visible = !!ghost || pieces.some(Boolean);
    },
    hide(index) {
      hidden = index;
      refreshVisibility();
    },
    update(dt, time) {
      clock = time;
      if (ghost) draw(ghost, 0.14 + Math.sin(time * 3.2) * 0.06, 1 + Math.sin(time * 3.2 + 0.8) * 0.02);
      for (const piece of pieces) {
        if (!piece || !(piece.pop || piece.kind.moving)) continue;
        piece.pop = Math.max(0, piece.pop - dt * 2.2);
        const t = 1 - piece.pop;
        // Sobe, cai e amassa um pouquinho ao tocar o chão.
        draw(piece, Math.abs(Math.sin(t * Math.PI * 1.6)) * piece.pop * 0.55, 1 - Math.sin(t * Math.PI * 3) * piece.pop * 0.22);
      }
    },
  };
}
