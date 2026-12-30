import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
} from 'three';
import { PALETTE } from '../config/palette';
import type { AreaId } from '../config/areas';
import { AREA_EDGES, EDGES, HOMES, walk, type NodeId } from '../config/village';
import type { Point } from '../world/curves';
import { ROADS_PACE } from '../config/roads';
import { createRandom } from '../core/random';
import { RESIDENTS, type Resident } from '../data/residents';
import { ShapeBuilder, vertexMaterial } from '../render/ShapeBuilder';
import { terrainHeight } from '../world/terrain';
import type { Entity } from './Entity';

const SKIN = 0xf2c29b;
const WALK_SPEED = 1.1;
/** Comprimento da perna; o braço é a mesma peça, um pouco encurtada. */
const LIMB_LENGTH = 0.49;

function createPerson(resident: Resident) {
  const root = new Group();
  const torso = new ShapeBuilder()
    .capsule(0.22, 0.3, resident.shirt, { at: [0, 0.72, 0] })
    .sphere(0.25, SKIN, { at: [0, 1.28, 0] })
    .sphere(0.27, resident.hair, { at: [0, 1.34, -0.05], scale: [1, 0.92, 1] })
    .sphere(0.032, 0x2d2019, { at: [-0.09, 1.27, 0.235] })
    .sphere(0.032, 0x2d2019, { at: [0.09, 1.27, 0.235] });
  if (resident.hat !== null) {
    torso.cylinder(0.34, 0.36, 0.05, resident.hat, { at: [0, 1.5, 0] }, 16);
    torso.cylinder(0.18, 0.22, resident.id === 'bento' ? 0.38 : 0.18, resident.hat, { at: [0, resident.id === 'bento' ? 1.7 : 1.6, 0] }, 14);
  }
  // Só a articulação: quem desenha é `createLimbs`.
  const limb = (x: number, y: number, length: number): Object3D => {
    const joint = new Object3D();
    joint.position.set(x, y, 0);
    joint.scale.y = length / LIMB_LENGTH;
    return joint;
  };
  root.add(torso.build('torso'));
  const legs = [limb(-0.11, 0.48, 0.49), limb(0.11, 0.48, 0.49)];
  const arms = [limb(-0.3, 0.92, 0.45), limb(0.3, 0.92, 0.45)];
  root.scale.setScalar(resident.scale);
  return { root, legs, arms };
}

/** Braços e pernas de todos em um desenho só, com a cor de cada um por instância. */
function createLimbs(people: { root: Group; legs: Object3D[]; arms: Object3D[] }[]) {
  const { geometry } = new ShapeBuilder().capsule(0.075, LIMB_LENGTH - 0.15, 0xffffff, { at: [0, -LIMB_LENGTH / 2 + 0.035, 0] }).build();
  const mesh = new InstancedMesh(geometry, vertexMaterial.clone(), people.length * 4);
  mesh.name = 'limbs';
  mesh.castShadow = mesh.receiveShadow = true;
  // Andam pela vila toda: não vale recalcular os limites a cada quadro.
  mesh.frustumCulled = false;
  const color = new Color();
  people.forEach((_, i) => {
    for (let k = 0; k < 4; k++) mesh.setColorAt(i * 4 + k, color.setHex(k < 2 ? PALETTE.woodDark : RESIDENTS[i]!.shirt));
  });
  const matrix = new Matrix4();
  return {
    mesh,
    update(): void {
      people.forEach(({ root, legs, arms }, i) => {
        root.updateMatrix();
        [...legs, ...arms].forEach((joint, k) => {
          joint.updateMatrix();
          mesh.setMatrixAt(i * 4 + k, root.visible ? matrix.multiplyMatrices(root.matrix, joint.matrix) : matrix.makeScale(0, 0, 0));
        });
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Lugar e direção a uma fração `t` da curva. */
function along(points: readonly Point[], t: number): { u: number; v: number; heading: number } {
  const at = Math.min(points.length - 1.001, Math.max(0, t * (points.length - 1)));
  const i = Math.floor(at);
  const [[au, av], [bu, bv]] = [points[i]!, points[i + 1]!];
  return { u: MathUtils.lerp(au, bu, at - i), v: MathUtils.lerp(av, bv, at - i), heading: Math.atan2(bu - au, bv - av) };
}

const lengthOf = (points: readonly Point[]): number => points.slice(1).reduce((sum, [u, v], i) => sum + Math.hypot(u - points[i]![0], v - points[i]![1]), 0);

export interface ResidentsEntity extends Entity {
  /** Moradores com pedido pronto para entregar ganham um aviso sobre a cabeça. */
  setAlerts(ids: readonly string[]): void;
  /** Mostra quem só chega depois de uma construção. */
  setBuilt(buildingIds: readonly string[]): void;
  /** Áreas abertas: os moradores passam a passear por elas. */
  setOpenAreas(ids: readonly AreaId[]): void;
  /** Em piso melhor, todos andam um pouco mais depressa. */
  setRoads(level: number): void;
  /** Para o morador e o vira para a câmera; false se ele já estava conversando. */
  greet(id: string): boolean;
  /** Deixa o morador parado em um ponto, virado para a câmera; null o libera para andar. */
  station(id: string, node: NodeId | null): void;
  readonly pickables: Object3D[];
}

export function createResidents(): ResidentsEntity {
  const random = createRandom(99);
  const group = new Group();
  const hidden = new MeshBasicMaterial({ visible: false });
  let pace = WALK_SPEED;
  let edges = EDGES;
  const neighbours = (node: NodeId): NodeId[] =>
    edges.flatMap(([a, b]) => (a === node ? [b] : b === node ? [a] : []));

  const people = RESIDENTS.map((resident) => {
    const person = createPerson(resident);
    const hit = new Mesh(new BoxGeometry(1.1, 1.9, 1.1), hidden);
    hit.position.y = 0.95;
    hit.userData.residentId = resident.id;
    const alert = new Mesh(
      new SphereGeometry(0.17, 12, 10),
      new MeshStandardMaterial({ color: PALETTE.yellow, emissive: PALETTE.yellow, emissiveIntensity: 0.6 }),
    );
    alert.visible = false;
    person.root.add(hit, alert);
    group.add(person.root);
    const from = HOMES[resident.id]!;
    const to = neighbours(from)[0]!;
    return { ...person, id: resident.id, hit, alert, from, to, t: random(), wait: 0, phase: random() * 6, greeting: false, stationed: false };
  });

  const limbs = createLimbs(people);
  group.add(limbs.mesh);

  return {
    object: group,
    pickables: people.map((p) => p.hit),
    setAlerts(ids) {
      for (const p of people) p.alert.visible = ids.includes(p.id);
    },
    setBuilt(buildingIds) {
      for (const [i, p] of people.entries()) {
        const needed = RESIDENTS[i]!.requires;
        p.root.visible = !needed || buildingIds.includes(needed);
        // Escondido também não pode ser clicado.
        if (p.root.visible) p.hit.layers.enable(0);
        else p.hit.layers.disable(0);
      }
    },
    setOpenAreas(ids) {
      edges = [...EDGES, ...ids.flatMap((id) => AREA_EDGES[id])];
      // Na visita a uma vila menor, ninguém fica preso onde ainda é mata.
      for (const p of people) {
        if (p.stationed || neighbours(p.from).includes(p.to)) continue;
        p.from = HOMES[p.id]!;
        p.to = neighbours(p.from)[0]!;
        p.t = 0;
      }
    },
    setRoads(level) {
      pace = WALK_SPEED * (1 + ROADS_PACE * (level - 1));
    },
    greet(id) {
      const person = people.find((p) => p.id === id);
      if (!person || person.greeting) return false;
      person.wait = 4;
      person.greeting = true;
      return true;
    },
    station(id, node) {
      const person = people.find((p) => p.id === id);
      if (!person || person.stationed === !!node) return;
      person.stationed = person.greeting = !!node;
      person.wait = node ? Infinity : 0;
      if (!node) return;
      person.from = node;
      person.to = neighbours(node)[0]!;
      person.t = 0;
    },
    update: (dt, time) => {
      for (const p of people) {
        let walking = false;
        if (p.wait > 0) {
          p.wait -= dt;
          if (p.wait <= 0) p.greeting = false;
        } else {
          walking = true;
          p.t += (pace * dt) / lengthOf(walk(p.from, p.to));
          if (p.t >= 1) {
            const options = neighbours(p.to).filter((n) => n !== p.from);
            const next = options.length ? options[Math.floor(random() * options.length)]! : p.from;
            p.from = p.to;
            p.to = next;
            p.t = 0;
            if (random() < 0.35) p.wait = 1 + random() * 4;
          }
        }
        const { u, v, heading: ahead } = along(walk(p.from, p.to), p.t);
        const swing = walking ? Math.sin(time * 9 + p.phase) * 0.6 : 0;
        p.root.position.set(u, terrainHeight(u, v) + Math.abs(swing) * 0.05, v);
        const heading = p.greeting ? 0 : ahead;
        const turn = Math.atan2(Math.sin(heading - p.root.rotation.y), Math.cos(heading - p.root.rotation.y));
        p.root.rotation.y += turn * Math.min(1, dt * 8);
        p.legs.forEach((leg, i) => (leg.rotation.x = i ? -swing : swing));
        p.arms.forEach((arm, i) => (arm.rotation.x = i ? swing * 0.7 : -swing * 0.7));
        p.alert.position.y = 2.1 + Math.sin(time * 4 + p.phase) * 0.09;
      }
      limbs.update();
    },
  };
}
