import { DoubleSide, Group, MathUtils, Mesh, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from '../config/palette';
import { LAYOUT } from '../config/world';
import { ShapeBuilder, vertexMaterial } from '../render/ShapeBuilder';
import { waveHeight } from '../world/waves';
import type { Entity } from './Entity';
import { gunwale, hullBand, type HullShape } from './hull';

const FISHING: HullShape = { length: 4.6, beam: 2.1, depth: 0.85, sheer: 0.35 };
const ROWBOAT: HullShape = { length: 2.3, beam: 1.15, depth: 0.45, sheer: 0.18 };

/** O casco é uma casca aberta: precisa ser visível por dentro e por fora. */
export const hullMaterial = vertexMaterial.clone();
hullMaterial.side = DoubleSide;

function buildHull(shape: HullShape, paint: number, trim: number): Group {
  const hull = new ShapeBuilder()
    .add(hullBand(shape, 0, 0.62), paint)
    .add(hullBand(shape, 0.62, 0.82), PALETTE.cream)
    .add(hullBand(shape, 0.82, 1), trim)
    .build('hull');
  hull.material = hullMaterial;

  const rim = new ShapeBuilder();
  const steps = 16;
  for (const side of [-1, 1]) {
    for (let i = 0; i < steps; i++) {
      const a = gunwale(shape, i / steps);
      const c = gunwale(shape, (i + 1) / steps);
      const dx = side * (c.x - a.x);
      const dy = c.y - a.y;
      const dz = c.z - a.z;
      rim.box([0.14, 0.12, Math.hypot(dx, dy, dz) + 0.06], PALETTE.woodLight, {
        at: [(side * (a.x + c.x)) / 2, (a.y + c.y) / 2 + 0.02, (a.z + c.z) / 2],
        rot: [-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0],
      });
    }
  }
  const stern = gunwale(shape, 0);
  rim.box([stern.x * 2 + 0.14, 0.12, 0.14], PALETTE.woodLight, { at: [0, stern.y + 0.02, stern.z] });
  const group = new Group();
  group.add(hull, rim.build('rim'));
  return group;
}

/** Faz o casco acompanhar as ondas: altura, arfagem e rolagem. */
export function float(group: Object3D, shape: HullShape, baseY: number, time: number, height = waveHeight): void {
  const { x: u, z: v } = group.position;
  const half = shape.length / 2;
  const fu = Math.sin(group.rotation.y) * half;
  const fv = Math.cos(group.rotation.y) * half;
  const bow = height(u + fu, v + fv, time);
  const stern = height(u - fu, v - fv, time);
  group.position.y = baseY + (bow + stern) / 2;
  group.rotation.x = -Math.atan2(bow - stern, shape.length) * 0.8;
  group.rotation.z = Math.sin(time * 1.1) * 0.04;
}

export interface BoatEntity extends Entity {
  /** Envia o barco ao mar ou o traz de volta; `instant` pula a viagem. */
  setAway(away: boolean, instant?: boolean): void;
}

/** O barco do jogador: casco, borda e tudo que vai no convés. */
function fishingBoatModel(): Group {
  const group = buildHull(FISHING, PALETTE.teal, PALETTE.red);
  const b = new ShapeBuilder();
  // Convés
  for (let i = 0; i < 11; i++) {
    const t = 0.08 + i * 0.077;
    b.box([gunwale(FISHING, t).x * 1.82, 0.08, 0.34], i % 2 ? PALETTE.wood : PALETTE.woodLight, { at: [0, -0.18, (t - 0.5) * FISHING.length] }, 0.02);
  }
  // Cabine
  b.box([1.15, 0.95, 1.05], PALETTE.cream, { at: [0, 0.3, -0.75] }, 0.12);
  b.box([1.4, 0.14, 1.35], PALETTE.red, { at: [0, 0.84, -0.75] });
  b.box([0.8, 0.4, 0.06], PALETTE.glass, { at: [0, 0.42, -0.21] });
  for (const x of [-0.58, 0.58]) b.box([0.06, 0.4, 0.6], PALETTE.glass, { at: [x, 0.42, -0.75] });
  b.cylinder(0.09, 0.11, 0.45, PALETTE.iron, { at: [0.3, 1.1, -1.0] });
  // Mastro, verga e bandeirinhas
  b.cylinder(0.055, 0.07, 2.3, PALETTE.woodDark, { at: [0, 0.95, 0.55] });
  b.cylinder(0.035, 0.035, 1.3, PALETTE.woodDark, { at: [0, 1.6, 0.55], rot: [0, 0, Math.PI / 2] });
  [PALETTE.yellow, PALETTE.red, PALETTE.blue, PALETTE.cream].forEach((c, i) => {
    b.cone(0.12, 0.24, c, { at: [-0.45 + i * 0.3, 1.45, 0.55], rot: [Math.PI, 0, 0], scale: [1, 1, 0.25] }, 3);
  });
  b.box([0.5, 0.3, 0.04], PALETTE.red, { at: [0.28, 2.0, 0.55] });
  // Carga e boias
  b.box([0.6, 0.36, 0.5], PALETTE.woodDark, { at: [-0.3, 0.04, 1.2], rot: [0, 0.3, 0] });
  for (let i = 0; i < 4; i++) b.sphere(0.12, PALETTE.fish, { at: [-0.45 + i * 0.11, 0.24, 1.2], scale: [0.5, 0.45, 1.4] });
  b.torus(0.22, 0.09, PALETTE.yellow, { at: [0.4, 0.0, 1.1], rot: [Math.PI / 2, 0, 0] });
  for (const z of [-0.6, 0.5]) b.torus(0.17, 0.07, PALETTE.white, { at: [-1.08, -0.2, z], rot: [0, Math.PI / 2, 0] });
  group.add(b.build('deck'));
  return group;
}

/** O barco do jogador parado em um lugar do mar, em uma malha só. */
export function createAnchoredBoat(u: number, v: number, rotation: number, height = waveHeight): Entity {
  const parts = fishingBoatModel().children.map((c) => (c as Mesh).geometry);
  const boat = new Mesh(mergeGeometries(parts), hullMaterial);
  for (const g of parts) g.dispose();
  boat.name = 'anchored-boat';
  boat.castShadow = boat.receiveShadow = true;
  boat.position.set(u, 0.36, v);
  boat.rotation.order = 'YXZ';
  boat.rotation.y = rotation;
  return { object: boat, update: (_dt, time) => float(boat, FISHING, 0.36, time, height) };
}

export function createFishingBoat(): BoatEntity {
  const group = fishingBoatModel();
  const { u, v, rotation } = LAYOUT.boat;
  const { du, dv, seconds } = LAYOUT.voyage;
  group.position.set(u, 0.36, v);
  group.rotation.order = 'YXZ';
  group.rotation.y = rotation;
  let goal = 0;
  let trip = 0;
  return {
    object: group,
    setAway(away, instant = false) {
      goal = away ? 1 : 0;
      if (instant) trip = goal;
      group.visible = trip < 1;
    },
    update: (dt, time) => {
      trip = goal > trip ? Math.min(goal, trip + dt / seconds) : Math.max(goal, trip - dt / seconds);
      group.visible = trip < 1;
      // Acelera ao sair do cais e vira a proa na volta.
      const k = trip * trip;
      group.position.x = u + du * k;
      group.position.z = v + dv * k;
      const returning = goal < trip && trip > 0.2;
      const heading = returning ? rotation + Math.PI : rotation;
      group.rotation.y = MathUtils.damp(group.rotation.y, heading, 3, dt);
      float(group, FISHING, 0.36, time);
    },
  };
}

export function createRowboat(): Entity {
  const group = buildHull(ROWBOAT, PALETTE.yellow, PALETTE.blue);
  const b = new ShapeBuilder()
    .box([0.9, 0.08, 0.22], PALETTE.wood, { at: [0, -0.1, -0.35] })
    .box([0.8, 0.08, 0.22], PALETTE.wood, { at: [0, -0.1, 0.35] });
  for (const s of [-1, 1]) {
    b.cylinder(0.03, 0.03, 1.5, PALETTE.woodLight, { at: [s * 0.28, 0.02, 0], rot: [Math.PI / 2, s * 0.15, 0] });
    b.box([0.16, 0.04, 0.34], PALETTE.woodLight, { at: [s * 0.4, 0.02, 0.8] });
  }
  group.add(b.build('oars'));
  // Encalhado na areia.
  const { u, v, rotation } = LAYOUT.rowboat;
  group.position.set(u, 0.62, v);
  group.rotation.set(0, rotation, 0.1);
  return { object: group };
}
