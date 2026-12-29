import { Color, ConeGeometry, CylinderGeometry, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from '../../config/palette';
import { LAYOUT, TERRAIN } from '../../config/world';
import { createRandom } from '../../core/random';
import type { Entity } from '../../entities/Entity';
import { distanceToPaths, gardenDistance, shoreDistance, terrainHeight } from '../../world/terrain';
import { ShapeBuilder, vertexMaterial } from '../ShapeBuilder';

function roundTree(leaf: number): ShapeBuilder {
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

interface Plant {
  at: Vector3;
  scale: number;
  turn: number;
  phase: number;
}

type Spot = readonly [number, number];

function plant([u, v]: Spot, scale: number, random: () => number): Plant {
  return { at: new Vector3(u, terrainHeight(u, v) - 0.05, v), scale, turn: random() * Math.PI * 2, phase: random() * 6 };
}

/** Posição da planta inclinada pela brisa; `amount` 0 a deixa parada. */
function pose({ at, scale, turn, phase }: Plant, time: number, amount: number): Matrix4 {
  const tilt = new Euler(Math.cos(time * 1.1 + phase) * amount * 0.6, turn, Math.sin(time * 1.3 + phase) * amount);
  return new Matrix4().compose(at, new Quaternion().setFromEuler(tilt), new Vector3().setScalar(scale));
}

/** Material próprio: alternar o mesmo entre malhas comuns e instanciadas custa caro ao Three.js. */
const groveMaterial = vertexMaterial.clone();

/** Um bosque da mesma árvore: um desenho só, e cada uma balança no seu ritmo. */
function grove(builder: ShapeBuilder, plants: Plant[], amount: number): Entity {
  const { geometry } = builder.build();
  const mesh = new InstancedMesh(geometry, groveMaterial, plants.length);
  mesh.name = 'grove';
  mesh.castShadow = mesh.receiveShadow = true;
  const update = (_dt: number, time: number): void => {
    plants.forEach((p, i) => mesh.setMatrixAt(i, pose(p, time, amount)));
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0, 0);
  return { object: mesh, update };
}

/** Baixos demais para o balanço aparecer: ficam parados, em uma malha só. */
function bushes(random: () => number): Mesh {
  const parts = LAYOUT.bushes.map((at) => {
    const bush = new ShapeBuilder()
      .blob(0.48, PALETTE.leaf, { at: [0, 0.3, 0], scale: [1, 0.8, 1] })
      .blob(0.34, PALETTE.leafLight, { at: [0.4, 0.22, 0.15] })
      .blob(0.3, PALETTE.grassDark, { at: [-0.38, 0.2, 0.1] });
    for (let i = 0; i < 5; i++) {
      bush.sphere(0.07, PALETTE.pink, { at: [random() * 0.6 - 0.3, 0.55 + random() * 0.15, random() * 0.5 - 0.1] });
    }
    return bush.build().geometry.applyMatrix4(pose(plant(at, 1, random), 0, 0));
  });
  const mesh = new Mesh(mergeGeometries(parts), vertexMaterial);
  mesh.name = 'bushes';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Árvores e arbustos. As copas balançam levemente com a brisa. */
function plants(): Entity[] {
  const random = createRandom(3);
  const round = LAYOUT.roundTrees.map((at) => {
    const leaf = random() > 0.5 ? PALETTE.leaf : PALETTE.leafLight;
    return { leaf, plant: plant(at, 0.85 + random() * 0.35, random) };
  });
  const pines = LAYOUT.pines.map((at) => plant(at, 0.9 + random() * 0.4, random));
  return [
    ...[PALETTE.leaf, PALETTE.leafLight].map((leaf) => grove(roundTree(leaf), round.filter((t) => t.leaf === leaf).map((t) => t.plant), 0.025)),
    grove(pine(), pines, 0.018),
    { object: bushes(random) },
  ];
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
    if (shoreDistance(u, v) < minShore || distanceToPaths(u, v) < 0.9 || gardenDistance(u, v) < 0.15) continue;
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

export interface VegetationEntity extends Entity {
  /** Fração da grama e das flores que aparece, de 0 a 1. */
  setGrassDensity(density: number): void;
  /** Tira a grama de baixo dos enfeites, em círculos [u, v, raio]. */
  clearGrass(circles: readonly (readonly [number, number, number])[]): void;
}

export function createVegetation(): VegetationEntity {
  // Peças minúsculas: poucas faces e sem tampas, que ninguém vê.
  const blade = (radius: number, height: number): BufferGeometry => new ConeGeometry(radius, height, 4, 1, true);
  const tuft = new ShapeBuilder()
    .add(blade(0.045, 0.28), PALETTE.white, { at: [0, 0.12, 0] })
    .add(blade(0.04, 0.22), PALETTE.white, { at: [0.08, 0.09, 0.02], rot: [0, 0, -0.35] })
    .add(blade(0.04, 0.2), PALETTE.white, { at: [-0.08, 0.08, -0.02], rot: [0, 0, 0.35] })
    .build('tuft');
  const flower = new ShapeBuilder()
    .add(new SphereGeometry(0.075, 7, 4), PALETTE.white, { at: [0, 0.14, 0], scale: [1, 0.6, 1] })
    .add(new CylinderGeometry(0.012, 0.012, 0.14, 3, 1, true), PALETTE.white, { at: [0, 0.07, 0] })
    .build('flower');
  const grass = [
    scatter(tuft.geometry, { ...LAYOUT.tufts, minShore: 2.6, colors: [PALETTE.grass, PALETTE.grassDark, PALETTE.leafLight] }),
    scatter(flower.geometry, { ...LAYOUT.flowers, minShore: 2.8, colors: [PALETTE.white, PALETTE.yellow, PALETTE.pink] }),
  ];
  const full = grass.map((mesh) => mesh.count);
  const original = grass.map((mesh) => mesh.instanceMatrix.array.slice());
  const trees = plants();
  const group = new Group();
  group.add(...trees.map((t) => t.object), ...grass);
  return {
    object: group,
    // A ordem do sorteio espalha pela ilha inteira: cortar o fim da lista rareia por igual.
    setGrassDensity: (density) => grass.forEach((mesh, i) => (mesh.count = Math.round(full[i]! * density))),
    clearGrass(circles) {
      grass.forEach((mesh, i) => {
        const matrices = mesh.instanceMatrix.array;
        matrices.set(original[i]!);
        for (let at = 0; at < full[i]! * 16; at += 16) {
          // Encolhida até sumir: tirar da lista mudaria o sorteio das outras.
          if (circles.some(([u, v, r]) => Math.hypot(matrices[at + 12]! - u, matrices[at + 14]! - v) < r + 0.12)) matrices.fill(0, at, at + 12);
        }
        mesh.instanceMatrix.needsUpdate = true;
      });
    },
    update: (dt, time) => trees.forEach((t) => t.update?.(dt, time)),
  };
}
