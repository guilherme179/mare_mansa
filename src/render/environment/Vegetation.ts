import { Color, ConeGeometry, CylinderGeometry, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { areaAt, AREAS, type AreaId } from '../../config/areas';
import { PALETTE } from '../../config/palette';
import { SCENERY } from '../../config/scenery';
import { LAYOUT, TERRAIN } from '../../config/world';
import { createRandom } from '../../core/random';
import type { Entity } from '../../entities/Entity';
import type { AreaView } from '../../entities/Wilds';
import { gardenDistance, nearRoad, shoreDistance, terrainHeight } from '../../world/terrain';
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

/** Moitas e clareiras: a grama cresce em manchas, não por igual. */
const tuftPatch = (u: number, v: number): number => Math.sin(u * 0.62 + Math.sin(v * 0.5) * 1.7) * Math.sin(v * 0.83 + Math.sin(u * 0.37) * 1.3);

/** Lugar para a grama: longe da água, dos caminhos, da horta e das construções. As contas mais baratas vêm antes. */
const grassGrows = (u: number, v: number, minShore: number): boolean =>
  tuftPatch(u, v) > -0.25 && !nearRoad(u, v, 0.25) && shoreDistance(u, v) >= minShore && gardenDistance(u, v) >= 0.15
  && !LAYOUT.clearings.some(([cu, cv, r]) => Math.hypot(u - cu, v - cv) < r);

/** Nas áreas novas a grama é um pouco mais rala: são muito maiores que o miolo da vila. */
const AREA_GRASS = 0.7;

/** Espalha uma forma pequena pela grama usando instancing. `rate`: sorteios por unidade quadrada, medidos na vila. */
function scatter(geometry: BufferGeometry, { count, seed, minShore, colors }: ScatterOptions, area?: AreaId, rate = 0): { mesh: InstancedMesh; rate: number } {
  const random = createRandom(seed);
  const land = area ? AREAS.find((a) => a.id === area)!.land : TERRAIN.island;
  // Na vila o sorteio insiste até a conta; nas áreas, cada tentativa vale um pedaço de chão.
  const ground = 4 * land.halfU * land.halfV;
  const tries = area ? Math.round(rate * AREA_GRASS * ground) : count * 40;
  let attempt = 0;
  const matrices: Matrix4[] = [];
  const tints: Color[] = [];
  const up = new Vector3(0, 1, 0);
  for (; attempt < tries && (area || matrices.length < count); attempt++) {
    const u = land.u + (random() * 2 - 1) * land.halfU;
    const v = land.v + (random() * 2 - 1) * land.halfV;
    if (areaAt(u, v) !== (area ?? null) || !grassGrows(u, v, minShore)) continue;
    if (area && SCENERY[area].blocks.some(([bu, bv, r]) => Math.hypot(u - bu, v - bv) < r)) continue;
    const s = 0.6 + random() * 0.8;
    matrices.push(new Matrix4().compose(
      new Vector3(u, terrainHeight(u, v), v),
      new Quaternion().setFromAxisAngle(up, random() * Math.PI * 2),
      new Vector3(s, s, s),
    ));
    tints.push(new Color(colors[Math.floor(random() * colors.length)]!));
  }
  const mesh = new InstancedMesh(geometry, new MeshStandardMaterial({ roughness: 0.9 }), matrices.length);
  matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
  tints.forEach((c, i) => mesh.setColorAt(i, c));
  mesh.receiveShadow = true;
  // Com todas no lugar: a conta não muda quando a grama rareia.
  mesh.computeBoundingSphere();
  return { mesh, rate: attempt / ground };
}

export interface VegetationEntity extends Entity {
  /** Fração da grama e das flores que aparece, de 0 a 1. */
  setGrassDensity(density: number): void;
  /** A grama das áreas novas volta conforme o mato sai. */
  setAreas(views: readonly AreaView[]): void;
  /** Tira a grama de baixo dos enfeites, em círculos [u, v, raio]. */
  clearGrass(circles: readonly (readonly [number, number, number])[]): void;
}

export function createVegetation(): VegetationEntity {
  // Peças minúsculas: poucas faces e sem tampas, que ninguém vê.
  const blade = (radius: number, height: number): BufferGeometry => new ConeGeometry(radius, height, 3, 1, true);
  const tuft = new ShapeBuilder()
    .add(blade(0.045, 0.28), PALETTE.white, { at: [0, 0.12, 0] })
    .add(blade(0.04, 0.22), PALETTE.white, { at: [0.08, 0.09, 0.02], rot: [0, 0, -0.35] })
    .add(blade(0.04, 0.2), PALETTE.white, { at: [-0.08, 0.08, -0.02], rot: [0, 0, 0.35] })
    .build('tuft');
  const flower = new ShapeBuilder()
    .add(new SphereGeometry(0.075, 7, 4), PALETTE.white, { at: [0, 0.14, 0], scale: [1, 0.6, 1] })
    .add(new CylinderGeometry(0.012, 0.012, 0.14, 3, 1, true), PALETTE.white, { at: [0, 0.07, 0] })
    .build('flower');
  // Nas áreas, a flor tem metade dos triângulos: são muitas a mais na tela.
  const smallFlower = new ShapeBuilder()
    .add(new SphereGeometry(0.078, 5, 3), PALETTE.white, { at: [0, 0.14, 0], scale: [1, 0.6, 1] })
    .add(new CylinderGeometry(0.012, 0.012, 0.14, 3, 1, true), PALETTE.white, { at: [0, 0.07, 0] })
    .build('small-flower');
  const tufts = { ...LAYOUT.tufts, minShore: 2.6, colors: [PALETTE.grass, PALETTE.grassDark, PALETTE.leafLight] };
  const flowers = { ...LAYOUT.flowers, minShore: 2.8, colors: [PALETTE.white, PALETTE.yellow, PALETTE.pink] };
  /** `grown`: fração que já nasceu, de 0 a 1. */
  const patch = (mesh: InstancedMesh, area?: AreaId) => ({ mesh, area, full: mesh.count, original: mesh.instanceMatrix.array.slice(), grown: area ? 0 : 1 });
  const [lawn, meadow] = [scatter(tuft.geometry, tufts), scatter(flower.geometry, flowers)];
  const grass = [
    patch(lawn.mesh),
    patch(meadow.mesh),
    ...AREAS.flatMap(({ id }, i) => [
      patch(scatter(tuft.geometry, { ...tufts, seed: 40 + i }, id, lawn.rate).mesh, id),
      patch(scatter(smallFlower.geometry, { ...flowers, seed: 50 + i }, id, meadow.rate).mesh, id),
    ]),
  ];
  for (const { mesh, area } of grass) mesh.name = area ? `grass-${area}` : 'grass';
  let density = 1;
  // A ordem do sorteio espalha pela ilha inteira: cortar o fim da lista rareia por igual.
  const thin = (): void => {
    for (const { mesh, full, grown } of grass) {
      mesh.count = Math.round(full * density * grown);
      mesh.visible = mesh.count > 0;
    }
  };
  thin();
  const trees = plants();
  const group = new Group();
  group.add(...trees.map((t) => t.object), ...grass.map((g) => g.mesh));
  return {
    object: group,
    setGrassDensity(value) {
      density = value;
      thin();
    },
    setAreas(views) {
      for (const patch of grass) {
        const view = views.find((v) => v.id === patch.area);
        if (view) patch.grown = view.open ? 1 : view.cleared;
      }
      thin();
    },
    clearGrass(circles) {
      for (const { mesh, full, original } of grass) {
        const matrices = mesh.instanceMatrix.array;
        matrices.set(original);
        for (let at = 0; at < full * 16; at += 16) {
          // Encolhida até sumir: tirar da lista mudaria o sorteio das outras.
          if (circles.some(([u, v, r]) => Math.hypot(matrices[at + 12]! - u, matrices[at + 14]! - v) < r + 0.12)) matrices.fill(0, at, at + 12);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    update: (dt, time) => trees.forEach((t) => t.update?.(dt, time)),
  };
}
