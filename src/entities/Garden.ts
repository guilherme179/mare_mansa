import {
  BatchedMesh,
  BoxGeometry,
  DoubleSide,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from '../config/palette';
import { LAYOUT } from '../config/world';
import { CROPS, type CropId } from '../data/crops';
import { ShapeBuilder, vertexMaterial } from '../render/ShapeBuilder';
import { CROP_HEIGHT, STAGES, bedGeometry, cropGeometry, stakeGeometry } from './cropModels';
import type { Entity } from './Entity';

export interface PlotView {
  state: 'locked' | 'empty' | 'growing' | 'ready';
  cropId: CropId | null;
  /** De 0 a 1. */
  progress: number;
}

export interface GardenEntity extends Entity {
  /** Sempre 12 canteiros. O 0 é o da frente, junto do portão; seguem para a direita e para o fundo. */
  sync(plots: readonly PlotView[]): void;
  /** Volumes invisíveis para clique; `userData.plot` é o número do canteiro. */
  readonly pickables: Object3D[];
}

const { columns, rows, pitch, width, depth } = LAYOUT.garden;
const PLOTS = columns * rows;

/** Centro do canteiro dentro da horta. */
function plotAt(index: number): [number, number] {
  const column = index % columns;
  const row = Math.floor(index / columns);
  return [(column - (columns - 1) / 2) * pitch[0], ((rows - 1) / 2 - row) * pitch[1]];
}

/** Estágio do desenho e quanto a planta já cresceu dentro dele. */
export function growth(progress: number): { stage: number; scale: number } {
  const p = Math.min(1, Math.max(0, progress)) * (STAGES - 1);
  const stage = Math.min(STAGES - 2, Math.floor(p));
  return { stage, scale: 0.86 + 0.2 * (p - stage) };
}

function scarecrow(b: ShapeBuilder, x: number, z: number): void {
  b.cylinder(0.05, 0.06, 1.5, PALETTE.woodDark, { at: [x, 0.7, z] }, 6);
  b.cylinder(0.04, 0.04, 1.25, PALETTE.woodDark, { at: [x, 1.08, z], rot: [0, 0, Math.PI / 2] }, 6);
  b.box([0.46, 0.5, 0.24], PALETTE.red, { at: [x, 0.92, z] });
  for (const side of [-1, 1]) {
    b.box([0.38, 0.19, 0.19], PALETTE.red, { at: [x + side * 0.38, 1.08, z] });
    b.cone(0.1, 0.2, PALETTE.yellow, { at: [x + side * 0.63, 1.07, z], rot: [0, 0, side * Math.PI / 2] }, 5);
  }
  b.box([0.13, 0.13, 0.02], PALETTE.yellow, { at: [x - 0.09, 0.84, z + 0.13] }, 0);
  b.blob(0.2, 0xf0d6a0, { at: [x, 1.38, z] }, 0, 1);
  for (const side of [-1, 1]) b.box([0.045, 0.06, 0.02], PALETTE.iron, { at: [x + side * 0.075, 1.4, z + 0.19] }, 0);
  b.cylinder(0.33, 0.36, 0.05, PALETTE.yellow, { at: [x, 1.52, z] }, 10);
  b.cone(0.21, 0.3, PALETTE.yellow, { at: [x, 1.68, z] }, 8);
}

/** Cerca com portão, placa, espantalho, regador e caixote: uma malha só. */
function surroundings(): Mesh {
  const b = new ShapeBuilder();
  const [hw, hd] = [width / 2, depth / 2];
  const post = (x: number, z: number, h: number): void => {
    b.cylinder(0.055, 0.07, h, PALETTE.woodLight, { at: [x, h / 2 - 0.05, z] }, 5);
  };
  /** Trecho reto; as ripas são um pouco tortas, de propósito. */
  const run = (ax: number, az: number, bx: number, bz: number, h: number, rails: readonly number[]): void => {
    const length = Math.hypot(bx - ax, bz - az);
    const parts = Math.round(length / 1);
    for (let i = 0; i <= parts; i++) {
      const t = i / parts;
      post(ax + (bx - ax) * t, az + (bz - az) * t, h);
    }
    rails.forEach((y, k) =>
      b.box([length + 0.1, 0.07, 0.04], k % 2 ? PALETTE.woodLight : PALETTE.wood, {
        at: [(ax + bx) / 2, y, (az + bz) / 2],
        rot: [0, Math.atan2(az - bz, bx - ax), k % 2 ? 0.008 : -0.008],
      }, 0),
    );
  };
  run(-hw, -hd, hw, -hd, 0.62, [0.24, 0.45]);
  run(hw, -hd, hw, hd, 0.5, [0.2, 0.37]);
  // Na frente a cerca é baixa, para não esconder os canteiros.
  run(-hw, hd, hw, hd, 0.36, [0.22]);
  run(-hw, -hd, -hw, -0.65, 0.5, [0.2, 0.37]);
  run(-hw, 0.65, -hw, hd, 0.5, [0.2, 0.37]);
  // Portão aberto, marcado por dois mourões mais altos.
  for (const z of [-0.65, 0.65]) {
    b.cylinder(0.08, 0.1, 0.85, PALETTE.wood, { at: [-hw, 0.38, z] }, 7);
    b.blob(0.11, PALETTE.woodLight, { at: [-hw, 0.84, z] }, 0, 0);
  }
  // Placa com um broto pintado.
  const [sx, sz] = [-hw - 0.3, 1.2];
  b.cylinder(0.05, 0.06, 0.95, PALETTE.woodDark, { at: [sx, 0.42, sz] }, 6);
  b.box([0.78, 0.5, 0.08], PALETTE.cream, { at: [sx, 0.92, sz + 0.05], rot: [0, 0, 0.04] }, 0.03);
  b.box([0.86, 0.07, 0.1], PALETTE.wood, { at: [sx, 1.18, sz + 0.05], rot: [0, 0, 0.04] }, 0);
  b.box([0.05, 0.24, 0.02], PALETTE.grassDark, { at: [sx, 0.86, sz + 0.1] }, 0);
  for (const side of [-1, 1]) b.blob(0.13, PALETTE.leaf, { at: [sx + side * 0.11, 0.99, sz + 0.1], rot: [0, 0, side * 0.5], scale: [1.1, 0.6, 0.2] }, 0, 1);
  scarecrow(b, 0.68, -hd - 0.12);
  // Regador, do lado de fora do portão.
  const [cx, cz] = [-hw - 0.35, 2.1];
  b.cylinder(0.14, 0.17, 0.28, PALETTE.teal, { at: [cx, 0.14, cz] }, 10);
  b.cylinder(0.025, 0.035, 0.34, PALETTE.teal, { at: [cx + 0.25, 0.2, cz], rot: [0, 0, -0.9] }, 5);
  b.cylinder(0.075, 0.04, 0.06, PALETTE.iron, { at: [cx + 0.4, 0.32, cz], rot: [0, 0, -0.9] }, 8);
  b.add(new TorusGeometry(0.12, 0.022, 4, 9), PALETTE.teal, { at: [cx - 0.13, 0.22, cz] });
  return b.build('garden');
}

interface HitShape {
  geometry: BufferGeometry;
  /** Centro do volume, sempre em um ponto que as plantas da frente não tapam. */
  y: number;
  z: number;
}

/** Volume de toque: o canteiro todo no chão e, na altura da planta, só o miolo, para não roubar o toque do de trás. */
function hitShape(height: number): HitShape {
  const [y, z] = height ? [height / 2, 0] : [0.15, -0.3];
  const parts = [new BoxGeometry(pitch[0], 0.3, pitch[1]).translate(0, 0.15, 0)];
  if (height) parts.push(new BoxGeometry(0.9, height, 0.5).translate(0, height / 2, 0));
  return { geometry: mergeGeometries(parts).translate(0, -y, -z), y, z };
}

export function createGarden(): GardenEntity {
  const root = new Group();
  root.add(surroundings());

  // Canteiros e plantas saem em um desenho só; trocar de estágio é trocar um número.
  const crops = CROPS.flatMap(({ id }) => Array.from({ length: STAGES }, (_, stage) => cropGeometry(id, stage)));
  const shapes = [bedGeometry(), stakeGeometry(), ...crops];
  const total = (count: (g: BufferGeometry) => number): number => shapes.reduce((sum, g) => sum + count(g), 0);
  const material = vertexMaterial.clone();
  material.side = DoubleSide;
  const mesh = new BatchedMesh(PLOTS * 2, total((g) => g.getAttribute('position').count), total((g) => g.index!.count), material);
  mesh.name = 'crops';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.sortObjects = mesh.perObjectFrustumCulled = mesh.frustumCulled = false;
  const [bed, stake, ...plants] = shapes.map((g) => {
    const id = mesh.addGeometry(g);
    g.dispose();
    return id;
  }) as [number, number, ...number[]];
  root.add(mesh);

  // A bolinha dourada das construções prontas, em tamanho de horta e em um desenho só.
  const markers = new InstancedMesh(
    new SphereGeometry(0.15, 12, 8),
    new MeshStandardMaterial({ color: PALETTE.yellow, emissive: PALETTE.yellow, emissiveIntensity: 0.5 }),
    PLOTS,
  );
  markers.name = 'ready';
  markers.count = 0;
  markers.frustumCulled = false;
  root.add(markers);

  const hits = { low: hitShape(0) } as Record<CropId | 'low', HitShape>;
  for (const { id } of CROPS) hits[id] = hitShape(CROP_HEIGHT[id]);
  const hidden = new MeshBasicMaterial({ visible: false });
  const matrix = new Matrix4();

  const plots = Array.from({ length: PLOTS }, (_, index) => {
    const [x, z] = plotAt(index);
    const hit = new Mesh(hits.low.geometry, hidden);
    hit.position.set(x, hits.low.y, z + hits.low.z);
    hit.userData.plot = index;
    root.add(hit);
    // Um pouco de desordem: cada canteiro virado um tantinho.
    const turn = Math.sin(index * 2.4) * 0.05;
    const ground = mesh.addInstance(stake);
    mesh.setMatrixAt(ground, matrix.makeRotationY(turn).setPosition(x, 0, z));
    const plant = mesh.addInstance(plants[0]!);
    mesh.setVisibleAt(plant, false);
    return { hit, ground, plant, at: new Vector3(x, 0.04, z), turn: Math.sin(index * 5.1) * 0.35, phase: index * 1.7, key: 'locked', scale: 0, ready: false, top: 0, pop: 0 };
  });

  const tilt = new Euler();
  const rotation = new Quaternion();
  const size = new Vector3();
  let synced = false;
  return {
    object: root,
    pickables: plots.map((p) => p.hit),
    sync(views) {
      plots.forEach((plot, i) => {
        const view = views[i];
        const crop = view && (view.state === 'growing' || view.state === 'ready') ? view.cropId : null;
        const { stage, scale } = view?.state === 'ready' ? { stage: STAGES - 1, scale: 1 } : growth(view?.progress ?? 0);
        plot.scale = crop ? scale : 0;
        const key = crop ? `${crop}${stage}` : (view?.state ?? 'locked');
        if (key === plot.key) return;
        plot.key = key;
        plot.ready = view?.state === 'ready';
        mesh.setGeometryIdAt(plot.ground, key === 'locked' ? stake : bed);
        mesh.setVisibleAt(plot.plant, !!crop);
        const shape = crop && stage > 1 ? hits[crop] : hits.low;
        plot.hit.geometry = shape.geometry;
        plot.hit.position.set(plot.at.x, shape.y, plot.at.z + shape.z);
        if (!crop) return;
        plot.top = CROP_HEIGHT[crop] + 0.35;
        mesh.setGeometryIdAt(plot.plant, plants[CROPS.findIndex((c) => c.id === crop) * STAGES + stage]!);
        // Mudou diante do jogador: a planta nasce de um pulinho.
        plot.pop = synced ? 1 : 0;
      });
      synced = true;
    },
    update(dt, time) {
      let ready = 0;
      for (const plot of plots) {
        if (!plot.scale) continue;
        plot.pop = Math.max(0, plot.pop - dt * 1.8);
        // A pronta respira e balança mais que as outras, sem pressa.
        const breath = plot.ready ? Math.sin(time * 2.2 + plot.phase) * 0.045 : 0;
        const sway = plot.ready ? 0.055 : 0.025;
        const pop = Math.sin(plot.pop * Math.PI * 2) * plot.pop * 0.22;
        const scale = plot.scale * (1 - pop);
        tilt.set(Math.cos(time * 1.1 + plot.phase) * sway * 0.5, plot.turn, Math.sin(time * 1.4 + plot.phase) * sway);
        size.set(scale * (1 - breath * 0.5), scale * (1 + breath), scale * (1 - breath * 0.5));
        mesh.setMatrixAt(plot.plant, matrix.compose(plot.at, rotation.setFromEuler(tilt), size));
        if (plot.ready) markers.setMatrixAt(ready++, matrix.makeTranslation(plot.at.x, plot.top + Math.sin(time * 3 + plot.phase) * 0.07, plot.at.z));
      }
      markers.count = ready;
      markers.visible = ready > 0;
      markers.instanceMatrix.needsUpdate = true;
    },
  };
}
