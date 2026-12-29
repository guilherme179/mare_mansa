import { BoxGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, type Object3D } from 'three';
import { PALETTE } from '../config/palette';
import { EDGES, HOMES, NODES, type NodeId } from '../config/village';
import { createRandom } from '../core/random';
import { RESIDENTS, type Resident } from '../data/residents';
import { ShapeBuilder } from '../render/ShapeBuilder';
import { terrainHeight } from '../world/terrain';
import type { Entity } from './Entity';

const SKIN = 0xf2c29b;
const WALK_SPEED = 1.1;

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
  const limb = (x: number, y: number, color: number, length: number): Mesh => {
    const mesh = new ShapeBuilder().capsule(0.075, length, color, { at: [0, -length / 2 - 0.04, 0] }).build('limb');
    mesh.position.set(x, y, 0);
    root.add(mesh);
    return mesh;
  };
  root.add(torso.build('torso'));
  const legs = [limb(-0.11, 0.48, PALETTE.woodDark, 0.34), limb(0.11, 0.48, PALETTE.woodDark, 0.34)];
  const arms = [limb(-0.3, 0.92, resident.shirt, 0.3), limb(0.3, 0.92, resident.shirt, 0.3)];
  root.scale.setScalar(resident.scale);
  return { root, legs, arms };
}

export interface ResidentsEntity extends Entity {
  /** Moradores com pedido pronto para entregar ganham um aviso sobre a cabeça. */
  setAlerts(ids: readonly string[]): void;
  /** Mostra quem só chega depois de uma construção. */
  setBuilt(buildingIds: readonly string[]): void;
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
  const neighbours = (node: NodeId): NodeId[] =>
    EDGES.flatMap(([a, b]) => (a === node ? [b] : b === node ? [a] : []));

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
        const [au, av] = NODES[p.from];
        const [bu, bv] = NODES[p.to];
        let walking = false;
        if (p.wait > 0) {
          p.wait -= dt;
          if (p.wait <= 0) p.greeting = false;
        } else {
          walking = true;
          p.t += (WALK_SPEED * dt) / Math.hypot(bu - au, bv - av);
          if (p.t >= 1) {
            const options = neighbours(p.to).filter((n) => n !== p.from);
            const next = options.length ? options[Math.floor(random() * options.length)]! : p.from;
            p.from = p.to;
            p.to = next;
            p.t = 0;
            if (random() < 0.35) p.wait = 1 + random() * 4;
          }
        }
        const [fu, fv] = NODES[p.from];
        const [tu, tv] = NODES[p.to];
        const u = MathUtils.lerp(fu, tu, p.t);
        const v = MathUtils.lerp(fv, tv, p.t);
        const swing = walking ? Math.sin(time * 9 + p.phase) * 0.6 : 0;
        p.root.position.set(u, terrainHeight(u, v) + Math.abs(swing) * 0.05, v);
        const heading = p.greeting ? 0 : Math.atan2(tu - fu, tv - fv);
        const turn = Math.atan2(Math.sin(heading - p.root.rotation.y), Math.cos(heading - p.root.rotation.y));
        p.root.rotation.y += turn * Math.min(1, dt * 8);
        p.legs.forEach((leg, i) => (leg.rotation.x = i ? -swing : swing));
        p.arms.forEach((arm, i) => (arm.rotation.x = i ? swing * 0.7 : -swing * 0.7));
        p.alert.position.y = 2.1 + Math.sin(time * 4 + p.phase) * 0.09;
      }
    },
  };
}
