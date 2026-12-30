import { Group, InstancedMesh, Matrix4 } from 'three';
import { PALETTE } from '../config/palette';
import { ROAD_PATHS } from '../config/village';
import { feetRefusal } from '../gameplay/decorating';
import { ShapeBuilder } from '../render/ShapeBuilder';
import { terrainHeight } from '../world/terrain';
import type { Entity } from './Entity';

type Circle = readonly [u: number, v: number, radius: number];

const SPACING = 4.2;
const FOOT = 0.32;

/** Beiras de rua onde cabe um poste ou uma floreira, alternando os lados. */
function curbSpots(): Circle[] {
  const spots: Circle[] = [];
  // As ruas largas e o anel; nas transversais e trilhas ficaria apertado.
  for (const { points, half } of ROAD_PATHS.slice(0, 3)) {
    let walked = 0;
    for (let i = 1; i < points.length; i++) {
      const [[au, av], [bu, bv]] = [points[i - 1]!, points[i]!];
      const length = Math.hypot(bu - au, bv - av);
      walked += length;
      if (walked < SPACING || !length) continue;
      const side = (spots.length % 2 ? -1 : 1) * (half + 0.75);
      const options = [side, -side].map((s): Circle => [bu - ((bv - av) / length) * s, bv + ((bu - au) / length) * s, FOOT]);
      const free = options.find((f) => !feetRefusal([f], []) && spots.every(([u, v]) => Math.hypot(u - f[0], v - f[1]) > SPACING * 0.8));
      if (!free) continue;
      spots.push(free);
      walked = 0;
    }
  }
  return spots;
}

const lamp = () =>
  new ShapeBuilder()
    .cylinder(0.14, 0.19, 0.22, PALETTE.iron, { at: [0, 0.11, 0] }, 8)
    .cylinder(0.05, 0.07, 1.75, PALETTE.iron, { at: [0, 1.05, 0] }, 6)
    .cylinder(0.15, 0.09, 0.1, PALETTE.iron, { at: [0, 1.95, 0] }, 8)
    .sphere(0.2, 0xffe9a8, { at: [0, 2.15, 0] })
    .cone(0.2, 0.16, PALETTE.iron, { at: [0, 2.38, 0] }, 8)
    .build('street-lamps');

const planter = () =>
  new ShapeBuilder()
    .cylinder(0.36, 0.27, 0.4, PALETTE.stone, { at: [0, 0.2, 0] }, 10)
    .blob(0.33, PALETTE.leaf, { at: [0, 0.5, 0], scale: [1, 0.75, 1] }, 0.12, 1)
    .sphere(0.09, PALETTE.pink, { at: [0.16, 0.7, 0.14] })
    .sphere(0.09, PALETTE.yellow, { at: [-0.17, 0.7, 0.08] })
    .sphere(0.09, PALETTE.white, { at: [0.02, 0.74, -0.16] })
    .build('street-planters');

export interface StreetFurnitureEntity extends Entity {
  /** Postes a partir do terceiro piso e floreiras no último. Enfeites do jogador têm preferência: `taken` é o chão deles. */
  sync(level: number, taken: readonly Circle[]): void;
}

export function createStreetFurniture(): StreetFurnitureEntity {
  const spots = curbSpots();
  const group = new Group();
  const lines = [lamp(), planter()].map(({ geometry, material, name }, line) => {
    const mine = spots.filter((_, i) => i % 2 === line);
    const mesh = new InstancedMesh(geometry, material, mine.length);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.visible = false;
    group.add(mesh);
    return { mesh, mine, from: 3 + line };
  });
  const matrix = new Matrix4();
  return {
    object: group,
    sync(level, taken) {
      for (const { mesh, mine, from } of lines) {
        mesh.visible = level >= from;
        if (!mesh.visible) continue;
        const free = mine.filter(([u, v, r]) => taken.every(([tu, tv, tr]) => Math.hypot(u - tu, v - tv) > r + tr));
        free.forEach(([u, v], i) => mesh.setMatrixAt(i, matrix.makeTranslation(u, terrainHeight(u, v), v)));
        mesh.count = free.length;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    },
  };
}
