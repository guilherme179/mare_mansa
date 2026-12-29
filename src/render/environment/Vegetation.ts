import { Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from 'three';
import { PALETTE } from '../../config/palette';
import { LAYOUT, TERRAIN } from '../../config/world';
import { createRandom } from '../../core/random';
import type { Entity } from '../../entities/Entity';
import { shoreDistance, terrainHeight } from '../../world/terrain';
import { ShapeBuilder } from '../ShapeBuilder';
import { distanceToPaths } from './Terrain';

function roundTree(random: () => number): ShapeBuilder {
  const leaf = random() > 0.5 ? PALETTE.leaf : PALETTE.leafLight;
  return new ShapeBuilder()
    .cylinder(0.16, 0.26, 1.3, PALETTE.woodDark, { at: [0, 0.6, 0] })
    .blob(0.95, leaf, { at: [0, 1.75, 0], scale: [1, 0.9, 1] })
    .blob(0.65, PALETTE.leafLight, { at: [0.55, 1.45, 0.25] })
    .blob(0.6, leaf, { at: [-0.55, 1.5, 0.1] })
    .blob(0.55, PALETTE.leafLight, { at: [-0.1, 2.4, 0.05] });
}

function pine(): ShapeBuilder {
  return new ShapeBuilder()
    .cylinder(0.14, 0.22, 0.8, PALETTE.woodDark, { at: [0, 0.35, 0] })
    .cone(0.95, 1.3, PALETTE.pine, { at: [0, 1.2, 0] }, 9)
    .cone(0.75, 1.15, PALETTE.pine, { at: [0, 1.85, 0], rot: [0, 0.4, 0] }, 9)
    .cone(0.52, 1.0, PALETTE.leaf, { at: [0, 2.45, 0] }, 9);
}

/** Árvores e arbustos balançam levemente com a brisa. */
function swayingPlants(): Entity {
  const group = new Group();
  const random = createRandom(3);
  const sway: { object: Group | InstancedMesh | ReturnType<ShapeBuilder['build']>; phase: number; amount: number }[] = [];
  const place = (builder: ShapeBuilder, [u, v]: readonly [number, number], scale: number, amount: number): void => {
    const mesh = builder.build('plant');
    mesh.position.set(u, terrainHeight(u, v) - 0.05, v);
    mesh.scale.setScalar(scale);
    mesh.rotation.y = random() * Math.PI * 2;
    group.add(mesh);
    sway.push({ object: mesh, phase: random() * 6, amount });
  };

  for (const at of LAYOUT.roundTrees) place(roundTree(random), at, 0.85 + random() * 0.35, 0.025);
  for (const at of LAYOUT.pines) place(pine(), at, 0.9 + random() * 0.4, 0.018);
  for (const at of LAYOUT.bushes) {
    const bush = new ShapeBuilder()
      .blob(0.48, PALETTE.leaf, { at: [0, 0.3, 0], scale: [1, 0.8, 1] })
      .blob(0.34, PALETTE.leafLight, { at: [0.4, 0.22, 0.15] })
      .blob(0.3, PALETTE.grassDark, { at: [-0.38, 0.2, 0.1] });
    for (let i = 0; i < 5; i++) {
      bush.sphere(0.07, PALETTE.pink, { at: [random() * 0.6 - 0.3, 0.55 + random() * 0.15, random() * 0.5 - 0.1] });
    }
    place(bush, at, 1, 0.012);
  }

  return {
    object: group,
    update: (_dt, time) => {
      for (const s of sway) {
        s.object.rotation.z = Math.sin(time * 1.3 + s.phase) * s.amount;
        s.object.rotation.x = Math.cos(time * 1.1 + s.phase) * s.amount * 0.6;
      }
    },
  };
}

interface ScatterOptions {
  count: number;
  seed: number;
  minShore: number;
  colors: readonly number[];
}

/** Espalha uma forma pequena pela grama usando instancing. */
function scatter(geometry: BufferGeometry, { count, seed, minShore, colors }: ScatterOptions): InstancedMesh {
  const random = createRandom(seed);
  const mesh = new InstancedMesh(geometry, new MeshStandardMaterial({ roughness: 0.9 }), count);
  const matrix = new Matrix4();
  const up = new Vector3(0, 1, 0);
  const color = new Color();
  let placed = 0;
  for (let attempt = 0; attempt < count * 30 && placed < count; attempt++) {
    const { island } = TERRAIN;
    const u = island.u + (random() * 2 - 1) * island.radiusU;
    const v = island.v + (random() * 2 - 1) * island.radiusV;
    if (shoreDistance(u, v) < minShore || distanceToPaths(u, v) < 0.9) continue;
    if (LAYOUT.clearings.some(([cu, cv, r]) => Math.hypot(u - cu, v - cv) < r)) continue;
    const s = 0.6 + random() * 0.8;
    matrix.compose(
      new Vector3(u, terrainHeight(u, v), v),
      new Quaternion().setFromAxisAngle(up, random() * Math.PI * 2),
      new Vector3(s, s, s),
    );
    mesh.setMatrixAt(placed, matrix);
    mesh.setColorAt(placed, color.setHex(colors[Math.floor(random() * colors.length)]!));
    placed++;
  }
  mesh.count = placed;
  mesh.receiveShadow = true;
  return mesh;
}

export function createVegetation(): Entity {
  const plants = swayingPlants();
  const tuft = new ShapeBuilder()
    .cone(0.045, 0.28, PALETTE.white, { at: [0, 0.12, 0] }, 4)
    .cone(0.04, 0.22, PALETTE.white, { at: [0.08, 0.09, 0.02], rot: [0, 0, -0.35] }, 4)
    .cone(0.04, 0.2, PALETTE.white, { at: [-0.08, 0.08, -0.02], rot: [0, 0, 0.35] }, 4)
    .build('tuft');
  const flower = new ShapeBuilder()
    .sphere(0.075, PALETTE.white, { at: [0, 0.14, 0], scale: [1, 0.6, 1] })
    .cylinder(0.012, 0.012, 0.14, PALETTE.white, { at: [0, 0.07, 0] }, 4)
    .build('flower');
  plants.object.add(
    scatter(tuft.geometry, { ...LAYOUT.tufts, minShore: 2.6, colors: [PALETTE.grass, PALETTE.grassDark, PALETTE.leafLight] }),
    scatter(flower.geometry, { ...LAYOUT.flowers, minShore: 2.8, colors: [PALETTE.white, PALETTE.yellow, PALETTE.pink] }),
  );
  return plants;
}
