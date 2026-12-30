import { SphereGeometry, TorusGeometry } from 'three';
import type { BuildingId } from '../data/buildings';
import { PALETTE } from '../config/palette';
import type { ShapeBuilder, Vec3 } from '../render/ShapeBuilder';
import {
  GOLD, awning, ball, bunting, facets, flowerBox, gableRoof, lantern, parasol, pennant,
  upperFloor, walls,
} from './buildingParts';
import { hullBand, hullPoint, type HullShape } from './hull';

/** Construções que chegam com as áreas novas. */
export type ExtraBuildingId = Extract<BuildingId, 'kiosk' | 'shipyard' | 'apiary' | 'observatory'>;

export const EXTRA_EAVES: Record<ExtraBuildingId, [number, number, number, number]> = {
  kiosk: [2, 2, 3.25, 3.25],
  shipyard: [2.1, 2.1, 3.25, 3.25],
  apiary: [1.85, 1.85, 2.95, 2.95],
  observatory: [2.1, 2.1, 3.4, 3.4],
};

const TAU = Math.PI * 2;
const DARK = 0x3a2018;
const STRAW = 0xe3b04b;
const DRY_STRAW = 0xdcbc78;
const COCONUT = 0x7fbf4a;
const NEW_WOOD = 0xecc48c;
const TAR = 0x5f3a28;
const HONEY = 0xe3a03a;
const HONEY_DARK = 0xcb862c;
const AMBER = 0xf2a21f;
const SKY = 0x9fcfe6;
const NAVY = 0x2c4a7c;
const DEEP_BLUE = 0x3d72ad;
const BRASS = 0xd79a35;

/** Telhado de quatro águas em feixes de palha, com rolos nas quinas. */
function thatchRoof(b: ShapeBuilder, width: number, depth: number, top: number, rise: number, rows = 4): void {
  const [W, D] = [width / 2 + 0.3, depth / 2 + 0.3];
  const ridge = Math.max(0.05, W - D);
  const slope = Math.atan2(rise, D);
  const length = Math.hypot(D, rise) / rows;
  const colors = [PALETTE.yellow, STRAW, DRY_STRAW];
  for (let face = 0; face < 4; face++) {
    // Frente, direita, fundo e esquerda; nos lados, a água termina em ponta.
    const [reach, half] = face % 2 ? [W, D] : [D, W];
    b.group({ rot: [0, (face * Math.PI) / 2, 0] }, () => {
      for (let r = 0; r < rows; r++) {
        const t = (r + 0.5) / rows;
        const wide = half - D * t + 0.05;
        const count = Math.max(1, Math.round((wide * 2) / 0.4));
        for (let k = 0; k < count; k++) {
          // Pontas desiguais, como palha cortada à mão.
          const tail = (k * 5 + r * 3 + face) % 4 === 0 ? 0.13 : 0.07;
          b.box([(wide * 2) / count - 0.02, 0.13, length + tail], colors[(r * 2 + k) % 3]!, {
            at: [((k + 0.5) / count - 0.5) * wide * 2, top + rise * t - tail * 0.3, reach - D * t + tail * 0.4],
            rot: [slope, 0, 0],
          }, 0.055);
        }
      }
    });
  }
  const y = top - 0.06;
  const peak = top + rise - 0.06;
  const [a, c, d, e]: Vec3[] = [[-W, y, D], [W, y, D], [W, y, -D], [-W, y, -D]];
  const [l, r]: Vec3[] = [[-ridge, peak, 0], [ridge, peak, 0]];
  facets(b, 0xb98a3a, [[a!, c!, r!, l!], [c!, d!, r!], [d!, e!, l!, r!], [e!, a!, l!]]);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const span = Math.hypot(D, rise, D);
      b.group({ at: [sx * (ridge + D / 2), top + rise / 2 + 0.1, (sz * D) / 2], rot: [0, -Math.atan2(sz, sx), 0] }, () =>
        b.cylinder(0.07, 0.09, span, PALETTE.rope, { rot: [0, 0, Math.atan2(D * Math.SQRT2, rise)] }, 6));
    }
  }
  b.cylinder(0.12, 0.12, ridge * 2 + 0.3, PALETTE.rope, { at: [0, top + rise + 0.05, 0], rot: [0, 0, Math.PI / 2] }, 8);
}

/** Balcão com a frente em faixas brancas e verde-água. */
function stripedCounter(b: ShapeBuilder, x: number, z: number, width: number): void {
  const count = Math.round(width / 0.26) | 1;
  b.box([width, 0.76, 0.42], PALETTE.woodLight, { at: [x, 0.56, z] });
  for (let i = 0; i < count; i++) {
    b.box([width / count, 0.72, 0.05], i % 2 ? PALETTE.teal : PALETTE.white, { at: [x + ((i + 0.5) / count - 0.5) * width, 0.56, z + 0.225] }, 0);
  }
  b.box([width + 0.16, 0.1, 0.66], NEW_WOOD, { at: [x, 0.98, z + 0.03] });
}

/** Coco verde aberto em cima, com canudo. */
function coconut(b: ShapeBuilder, [x, y, z]: Vec3, size = 1): void {
  ball(b, 0.17 * size, COCONUT, { at: [x, y + 0.15 * size, z], scale: [1, 0.95, 1] });
  b.cylinder(0.1 * size, 0.12 * size, 0.05 * size, PALETTE.cream, { at: [x, y + 0.29 * size, z] }, 8);
  b.cylinder(0.018, 0.018, 0.24 * size, PALETTE.red, { at: [x + 0.05, y + 0.4 * size, z], rot: [0, 0, -0.35] }, 4);
}

function surfboard(b: ShapeBuilder, at: Vec3, color: number, stripe: number, lean: number): void {
  b.group({ at, rot: [-0.1, 0.12, lean] }, () => {
    b.sphere(1, color, { scale: [0.23, 1.02, 0.06] });
    b.sphere(1, stripe, { at: [0, 0, 0.012], scale: [0.055, 0.97, 0.06] });
    b.box([0.4, 0.12, 0.05], stripe, { at: [0, -0.42, 0.035] }, 0);
  });
}

const BOAT: HullShape = { length: 2.75, beam: 1, depth: 0.66, sheer: 0.34 };

/** Casco pela metade: tábuas embaixo e o cavername à mostra em cima. */
function unfinishedHull(b: ShapeBuilder): void {
  const inside = (from: number, to: number) => {
    const g = hullBand(BOAT, from, to, 10, 1);
    const p = g.getAttribute('position');
    // A mesma faixa vista por dentro: cada triângulo troca de lado.
    for (let i = 0; i < p.count; i += 3) {
      const [x, y, z] = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
      p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      p.setXYZ(i + 2, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  };
  [0, 0.36, 0.52, 0.66, 0.78].forEach((r, i, all) => {
    if (i) b.add(hullBand(BOAT, all[i - 1]!, r, 12, 1), i % 2 ? PALETTE.wood : PALETTE.woodLight);
  });
  b.add(inside(0, 0.78), PALETTE.wood);
  // A cinta de cima já está no lugar, dos dois lados.
  b.add(hullBand(BOAT, 0.95, 1, 12, 1), NEW_WOOD).add(inside(0.95, 1), NEW_WOOD);
  for (let i = 0; i < 8; i++) {
    const t = 0.03 + i * 0.122;
    for (const side of [-1, 1]) {
      const steps = [0.05, 0.4, 0.7, 1.08];
      for (let k = 1; k < steps.length; k++) {
        const [p, q] = [hullPoint(BOAT, t, steps[k - 1]!, side), hullPoint(BOAT, t, Math.min(1, steps[k]!), side)];
        if (steps[k]! > 1) q[1] += 0.07;
        // As cavernas ficam por dentro das tábuas.
        p[0] *= 0.86;
        q[0] *= 0.86;
        const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
        b.box([0.07, Math.hypot(dx, dy) + 0.04, 0.09], NEW_WOOD, { at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2]], rot: [0, 0, -Math.atan2(dx, dy)] }, 0);
      }
    }
  }
  const prow = hullPoint(BOAT, 1, 1, 1);
  b.box([0.12, 0.72, 0.14], NEW_WOOD, { at: [0, prow[1] - 0.08, prow[2] + 0.03], rot: [0.16, 0, 0] }, 0.03);
  b.box([0.1, 0.12, 2.2], NEW_WOOD, { at: [0, -BOAT.depth, -0.24] }, 0.03);
  for (const z of [-0.6, 0.35]) b.box([0.94, 0.05, 0.2], PALETTE.woodLight, { at: [0, -0.06, z] }, 0);
}

function sawhorse(b: ShapeBuilder, x: number, z: number, height: number): void {
  b.box([0.12, 0.12, 1.02], PALETTE.wood, { at: [x, height, z] }, 0.03);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box([0.08, height + 0.05, 0.08], PALETTE.woodDark, { at: [x + sx * 0.12, height / 2, z + sz * 0.36], rot: [0, 0, sx * 0.32] }, 0);
  }
}

/** Vela pendurada pela verga, com a barriga para a frente; `point` a deixa triangular. */
function sail(b: ShapeBuilder, [x, y, z]: Vec3, width: number, height: number, colors: readonly number[], point = false): void {
  const [cols, rows] = [4, colors.length];
  const at = (c: number, r: number): Vec3 => {
    const [u, v] = [c / cols - 0.5, r / rows];
    const half = point ? 1 - v : 1;
    return [x + u * width * half, y - v * height, z + Math.sin(v * Math.PI * 0.85) * 0.16 * (1 - (2 * u) ** 2 * 0.6)];
  };
  colors.forEach((color, r) =>
    facets(b, color, Array.from({ length: cols }, (_, c) => [at(c, r + 1), at(c + 1, r + 1), at(c + 1, r), at(c, r)])));
}

/** Caixa de abelhas de dois andares, com pés, alvado e tampa. */
function hive(b: ShapeBuilder, x: number, z: number, color: number, turn = 0): void {
  b.group({ at: [x, 0, z], rot: [0, turn, 0] }, () => {
    b.box([0.62, 0.08, 0.6], PALETTE.woodDark, { at: [0, 0.2, 0.04] }, 0);
    for (const sx of [-0.24, 0.24]) b.box([0.08, 0.2, 0.44], PALETTE.woodDark, { at: [sx, 0.1, 0] }, 0);
    b.box([0.58, 0.38, 0.52], color, { at: [0, 0.42, 0] }, 0.04);
    b.box([0.58, 0.3, 0.52], color, { at: [0, 0.78, 0] }, 0.04);
    b.box([0.6, 0.035, 0.54], PALETTE.wood, { at: [0, 0.62, 0] }, 0);
    b.box([0.68, 0.1, 0.62], PALETTE.woodLight, { at: [0, 0.97, 0] }, 0.03);
    b.box([0.34, 0.07, 0.04], DARK, { at: [0, 0.3, 0.26] }, 0);
    b.box([0.16, 0.05, 0.04], PALETTE.wood, { at: [0, 0.82, 0.27] }, 0);
  });
}

/** Colmeia redonda de palha, em rolos. */
function skep(b: ShapeBuilder, x: number, z: number): void {
  b.cylinder(0.4, 0.4, 0.08, PALETTE.wood, { at: [x, 0.3, z] }, 10);
  for (const a of [0.5, 2.6, 4.7]) b.box([0.08, 0.3, 0.08], PALETTE.woodDark, { at: [x + Math.cos(a) * 0.26, 0.14, z + Math.sin(a) * 0.26] }, 0);
  [0.33, 0.35, 0.32, 0.25, 0.14].forEach((r, i) => {
    b.add(new SphereGeometry(r, 11, 3), i % 2 ? PALETTE.rope : PALETTE.yellow, { at: [x, 0.42 + i * 0.14, z], scale: [1, 0.33, 1] });
    b.cylinder(r * 0.86, r * 0.92, 0.1, STRAW, { at: [x, 0.48 + i * 0.13, z] }, 8);
  });
  b.cylinder(0.09, 0.09, 0.06, DARK, { at: [x, 0.47, z + 0.33], rot: [Math.PI / 2, 0, 0] }, 8);
}

/** Moita com flores no alto. */
function blooms(b: ShapeBuilder, [x, y, z]: Vec3, colors: readonly number[]): void {
  b.add(new SphereGeometry(0.2, 8, 4), PALETTE.leaf, { at: [x, y + 0.07, z], rot: [0, x, 0], scale: [1.25, 0.9, 1] });
  colors.forEach((color, i) => {
    const a = (i / colors.length) * TAU + x;
    b.add(new SphereGeometry(0.085, 6, 3), color, { at: [x + Math.cos(a) * 0.15, y + 0.24, z + Math.sin(a) * 0.12], scale: [1, 0.75, 1] });
  });
}

function honeyJar(b: ShapeBuilder, [x, y, z]: Vec3, size = 1): void {
  b.cylinder(0.12 * size, 0.135 * size, 0.27 * size, GOLD, { at: [x, y + 0.135 * size, z] }, 8);
  b.cylinder(0.1 * size, 0.1 * size, 0.07 * size, PALETTE.cream, { at: [x, y + 0.3 * size, z] }, 8);
}

/** Abelha de cara para +x: gomos em volta do corpo, asas claras e antenas. */
function bee(b: ShapeBuilder): void {
  const stripes = 7;
  for (let i = 0; i < stripes; i++) {
    b.add(new SphereGeometry(0.5, 12, 2, 0, TAU, (i / stripes) * Math.PI, Math.PI / stripes), i % 2 ? DARK : PALETTE.yellow, { rot: [0, 0, Math.PI / 2], scale: [0.86, 1.5, 0.9] });
  }
  b.cone(0.09, 0.26, DARK, { at: [-0.84, 0, 0], rot: [0, 0, Math.PI / 2] }, 6);
  b.add(new SphereGeometry(0.36, 12, 7), PALETTE.yellow, { at: [0.72, 0.1, 0] });
  b.box([0.03, 0.03, 0.14], DARK, { at: [1.065, 0.02, 0] }, 0);
  for (const s of [-1, 1]) {
    ball(b, 0.13, PALETTE.white, { at: [0.97, 0.2, s * 0.15] });
    ball(b, 0.08, DARK, { at: [1.06, 0.2, s * 0.14] });
    ball(b, 0.07, PALETTE.pink, { at: [0.99, 0.0, s * 0.21] });
    b.cylinder(0.025, 0.03, 0.36, DARK, { at: [0.82, 0.52, s * 0.14], rot: [s * 0.35, 0, -0.35] }, 5);
    ball(b, 0.07, DARK, { at: [0.9, 0.7, s * 0.21] });
    // Asas abertas para cima e para trás.
    b.add(new SphereGeometry(0.42, 11, 6), 0xeaf7fb, { at: [-0.05, 0.72, s * 0.36], rot: [s * 0.42, s * 0.35, 0.3], scale: [0.72, 1.25, 0.13] });
    b.add(new SphereGeometry(0.3, 10, 5), 0xd5edf5, { at: [-0.5, 0.52, s * 0.34], rot: [s * 0.5, s * 0.3, 0.85], scale: [0.7, 1.2, 0.14] });
    for (const x of [-0.25, 0.3]) b.cylinder(0.03, 0.03, 0.3, DARK, { at: [x, -0.48, s * 0.2], rot: [s * -0.3, 0, 0] }, 4);
  }
}

/** Para onde a fenda da cúpula e o telescópio olham. */
const SLIT = 0.62;

/** Cúpula em gomos com a fenda aberta, e o telescópio saindo por ela. */
function dome(b: ShapeBuilder, at: Vec3, radius: number, colors: readonly [number, number], trim: number, telescope: number): void {
  const gores = 10;
  const gap = 0.52;
  b.group({ at, rot: [0, SLIT, 0] }, () => {
    for (let i = 0; i < gores; i++) {
      const wide = (TAU - gap) / gores;
      b.add(new SphereGeometry(radius, 2, 7, Math.PI / 2 + gap / 2 + i * wide, wide, 0, Math.PI / 2), colors[i % 2]!);
    }
    b.add(new SphereGeometry(radius * 0.93, 14, 5, 0, TAU, 0, Math.PI / 2), NAVY);
    b.cylinder(radius + 0.07, radius + 0.07, 0.16, trim, { at: [0, 0.02, 0] }, 20);
    // Trilhos dos dois lados da fenda.
    for (const s of [-1, 1]) {
      b.add(new TorusGeometry(radius + 0.01, 0.045, 4, 9, Math.PI / 2), trim, { rot: [0, -Math.PI / 2 + (s * gap) / 2, 0] });
    }
    ball(b, 0.13, trim, { at: [0, radius + 0.06, 0] });
    b.group({ at: [0, radius * 0.42, radius * 0.3], rot: [0.92, 0, 0], scale: [telescope, telescope, telescope] }, () => {
      b.cylinder(0.15, 0.15, 0.9, BRASS, { at: [0, 0.45, 0] }, 12);
      b.cylinder(0.2, 0.18, 0.62, GOLD, { at: [0, 1.15, 0] }, 12);
      for (const y of [0.84, 1.46]) b.cylinder(0.235, 0.235, 0.09, BRASS, { at: [0, y, 0] }, 12);
      b.cylinder(0.17, 0.17, 0.03, PALETTE.glass, { at: [0, 1.5, 0] }, 12);
    });
  });
}

/** Peça colada na parede da torre, no ângulo `a` (0 = frente). */
const onTower = (b: ShapeBuilder, radius: number, a: number, y: number, draw: () => void): void => {
  b.group({ at: [Math.sin(a) * radius, y, Math.cos(a) * radius], rot: [0, a, 0] }, draw);
};

function porthole(b: ShapeBuilder, size: number): void {
  b.cylinder(size, size, 0.1, GOLD, { rot: [Math.PI / 2, 0, 0] }, 12);
  b.cylinder(size * 0.72, size * 0.72, 0.13, PALETTE.glass, { rot: [Math.PI / 2, 0, 0] }, 12);
}

function star(b: ShapeBuilder, size: number): void {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    b.cone(size * 0.42, size, GOLD, { at: [Math.sin(a) * size * 0.42, Math.cos(a) * size * 0.42, 0], rot: [0, 0, -a], scale: [1, 1, 0.4] }, 4);
  }
}

export const EXTRA_MODELS: Record<ExtraBuildingId, (b: ShapeBuilder, level: number) => void> = {
  kiosk: (b, level) => {
    const eave = EXTRA_EAVES.kiosk[level - 1]!;
    for (let i = 0; i < 8; i++) b.box([0.38, 0.18, 2.4], i % 2 ? PALETTE.woodLight : NEW_WOOD, { at: [-1.33 + i * 0.38, 0.09, 0] }, 0.04);
    for (const x of [-1.25, 1.25]) for (const z of [-0.9, 0.86]) b.cylinder(0.09, 0.1, 2, PALETTE.woodLight, { at: [x, 1.1, z] }, 8);
    b.box([2.4, 0.9, 0.08], PALETTE.woodLight, { at: [0, 0.6, -0.92] });
    stripedCounter(b, 0, 0.98, 2.3);
    if (level < 3) thatchRoof(b, 2.6, 1.9, eave, 1.05);
    for (const [x, z, size] of [[-0.78, 1.14, 1.15], [-0.3, 1.12, 1], [0.12, 0.95, 1]] as const) coconut(b, [x, 1.02, z], size);
    // O guarda-solzinho no coco da esquerda.
    b.cylinder(0.015, 0.015, 0.4, PALETTE.woodDark, { at: [-0.86, 1.5, 1.2], rot: [0.2, 0, 0.2] }, 4);
    b.cone(0.25, 0.15, PALETTE.red, { at: [-0.9, 1.68, 1.26], rot: [0.3, 0, 0.2] }, 8);
    ball(b, 0.03, PALETTE.white, { at: [-0.915, 1.76, 1.285] });
    // Banquinhos e um engradado de cocos.
    for (const x of [-0.5, 0.45]) {
      b.cylinder(0.18, 0.18, 0.08, PALETTE.teal, { at: [x, 0.58, 1.55] }, 10);
      b.cylinder(0.05, 0.09, 0.55, PALETTE.woodLight, { at: [x, 0.28, 1.55] }, 6);
    }
    b.box([0.62, 0.36, 0.5], PALETTE.woodLight, { at: [1.85, 0.2, -0.05], rot: [0, 0.2, 0] });
    for (const [x, z] of [[1.7, 0], [1.98, -0.08], [1.85, -0.2]] as const) ball(b, 0.16, COCONUT, { at: [x, 0.43, z] });
    if (level < 2) return;
    // Balcão que dobra para o lado, com toldo próprio, e as pranchas.
    stripedCounter(b, 1.8, 0.98, 1.05);
    awning(b, [1.9, 1.86, 1.02], 1, 0.82, [PALETTE.teal, PALETTE.white]);
    for (const x of [1.48, 2.28]) b.cylinder(0.045, 0.05, 1.75, PALETTE.woodLight, { at: [x, 1, 0.72] }, 6);
    b.cylinder(0.13, 0.11, 0.3, 0xffa63d, { at: [1.6, 1.18, 1.05] }, 10);
    b.cylinder(0.135, 0.135, 0.05, PALETTE.white, { at: [1.6, 1.35, 1.05] }, 10);
    coconut(b, [2, 1.02, 1.08], 1.05);
    ball(b, 0.13, PALETTE.yellow, { at: [0.6, 1.17, 1], scale: [0.85, 1.25, 0.85] });
    b.cone(0.11, 0.24, PALETTE.leaf, { at: [0.6, 1.42, 1] }, 5);
    for (const x of [0.86, 1.02]) ball(b, 0.1, PALETTE.red, { at: [x, 1.1, 1.05] });
    surfboard(b, [-2.02, 0.98, 0.5], PALETTE.yellow, PALETTE.white, 0.05);
    surfboard(b, [-1.72, 0.98, 1], PALETTE.red, PALETTE.white, -0.04);
    if (level < 3) return;
    // Deque no alto: palha na beirada, grade e guarda-sol; a cobertura vira uma cabaninha.
    const deck = 2.1;
    for (let i = 0; i < 8; i++) b.box([0.4, 0.16, 2.35], i % 2 ? PALETTE.woodLight : NEW_WOOD, { at: [-1.4 + i * 0.4, deck, 0] }, 0.04);
    for (let i = 0; i < 9; i++) {
      b.box([0.38, 0.11, 0.42], [PALETTE.yellow, STRAW, PALETTE.rope][i % 3]!, { at: [-1.52 + i * 0.38, deck - 0.1, 1.28], rot: [0.75, 0, 0] }, 0.05);
      if (i < 6) for (const s of [-1, 1]) b.box([0.42, 0.11, 0.38], [PALETTE.yellow, STRAW, PALETTE.rope][i % 3]!, { at: [s * 1.68, deck - 0.1, 0.98 - i * 0.38], rot: [0, 0, s * -0.75] }, 0.05);
    }
    for (let i = 0; i < 7; i++) b.box([0.07, 0.5, 0.07], PALETTE.white, { at: [-1.5 + i * 0.5, deck + 0.32, 1.12] }, 0);
    b.box([3.1, 0.08, 0.1], PALETTE.woodLight, { at: [0, deck + 0.58, 1.12] }, 0);
    for (const x of [-1.53, 1.53]) {
      b.box([0.1, 0.08, 2.2], PALETTE.woodLight, { at: [x, deck + 0.58, 0.05] }, 0);
      for (const z of [-0.4, 0.35]) b.box([0.07, 0.5, 0.07], PALETTE.white, { at: [x, deck + 0.32, z] }, 0);
    }
    parasol(b, [0.92, deck + 0.08, 0.3], 0.78, [PALETTE.red, PALETTE.white]);
    coconut(b, [0.8, deck + 0.72, 0.42], 0.75);
    b.group({ at: [-0.68, 0, -0.1] }, () => {
      for (const x of [-0.62, 0.62]) for (const z of [-0.6, 0.6]) b.cylinder(0.06, 0.07, 1.1, PALETTE.woodLight, { at: [x, deck + 0.6, z] }, 6);
      thatchRoof(b, 1.3, 1.2, eave, 0.8, 3);
    });
    for (const x of [-1.05, 1.05]) lantern(b, [x, 1.62, 1.3]);
    if (level < 4) return;
    // O coco gigante, aberto em cima e com canudo listrado.
    b.group({ at: [-0.68, eave + 1.18, -0.1], rot: [0.12, 0, -0.1] }, () => {
      b.sphere(0.66, COCONUT, { scale: [1, 0.95, 1] });
      b.cylinder(0.4, 0.5, 0.2, 0xa5d86a, { at: [0, 0.53, 0] }, 14);
      b.cylinder(0.36, 0.36, 0.04, PALETTE.cream, { at: [0, 0.625, 0] }, 14);
      b.cylinder(0.25, 0.25, 0.04, 0xcdeef0, { at: [0, 0.64, 0] }, 12);
      b.group({ at: [0.12, 0.5, 0], rot: [0, 0, -0.3] }, () => {
        for (let i = 0; i < 5; i++) b.cylinder(0.065, 0.065, 0.17, i % 2 ? PALETTE.white : PALETTE.red, { at: [0, 0.08 + i * 0.17, 0] }, 8);
        b.cylinder(0.065, 0.065, 0.36, PALETTE.red, { at: [0.15, 0.92, 0], rot: [0, 0, -1.25] }, 8);
      });
    });
    bunting(b, [-1.5, deck + 0.52, 1.2], [1.5, deck + 0.52, 1.2], 0.14);
    pennant(b, [1.5, deck + 0.5, -0.95], 1.3, PALETTE.teal);
  },
  shipyard: (b, level) => {
    const eave = EXTRA_EAVES.shipyard[level - 1]!;
    b.group({ at: [-0.3, 0, -0.15] }, () => {
      b.box([3.2, 0.14, 2.3], PALETTE.stone, { at: [0, 0.05, 0.05] });
      for (const x of [-1.45, 1.45]) {
        for (const z of [-0.8, 0.85]) b.box([0.2, 2, 0.2], PALETTE.woodDark, { at: [x, 1.1, z] });
        // Mão-francesa e o fechamento lateral, só até a metade.
        b.box([0.1, 0.7, 0.1], PALETTE.woodDark, { at: [x * 0.87, 1.82, 0.85], rot: [0, 0, x > 0 ? -0.8 : 0.8] }, 0);
        for (let i = 0; i < 5; i++) b.box([0.1, 0.38, 1.5], i % 2 ? TAR : PALETTE.woodDark, { at: [x, 0.3 + i * 0.36, 0] }, 0.03);
      }
      for (let i = 0; i < 5; i++) b.box([2.9, 0.38, 0.1], i % 2 ? TAR : PALETTE.woodDark, { at: [0, 0.3 + i * 0.36, -0.85] }, 0.03);
      b.box([3, 0.18, 0.16], TAR, { at: [0, 2.02, 0.87] });
      if (level > 2) {
        upperFloor(b, 2.9, 1.15, 1.8, 2.1, [PALETTE.woodDark, TAR], PALETTE.wood);
        for (const x of [-0.8, 0.8]) b.box([0.7, 0.6, 0.06], PALETTE.glass, { at: [x, 2.7, 0.9] }, 0);
      }
      gableRoof(b, 2.9, 1.8, eave, 0.95, [PALETTE.blue, DEEP_BLUE]);
      // Frontões de tábua escura.
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box([0.08, 0.25, 1.9 * (1 - (i + 0.4) / 4)], i % 2 ? TAR : PALETTE.woodDark, { at: [s * 1.44, eave + 0.1 + i * 0.22, 0] }, 0);
    });
    for (const x of [-1.15, 0.45]) sawhorse(b, x, 0.98, 0.4);
    b.group({ at: [-0.3, 1.12, 0.98], rot: [0, Math.PI / 2, 0] }, () => unfinishedHull(b));
    // Tábuas novas empilhadas e a lata de tinta.
    for (let i = 0; i < 4; i++) b.box([0.2, 0.09, 1.7], i % 2 ? PALETTE.woodLight : NEW_WOOD, { at: [1.62 + (i % 2) * 0.22, 0.06 + (i >> 1) * 0.1, -0.25], rot: [0, i * 0.03, 0] }, 0);
    b.cylinder(0.14, 0.12, 0.26, PALETTE.red, { at: [1.45, 0.13, 1.35] }, 10);
    b.cylinder(0.11, 0.11, 0.02, 0xf0837a, { at: [1.45, 0.265, 1.35] }, 10);
    if (level < 2) return;
    // Guindaste de madeira: poste, lança, corda e gancho.
    const lift = level < 3 ? 3.5 : 4.15;
    b.group({ at: [1.98, 0, 0.72], rot: [0, 0.35, 0] }, () => {
      b.box([0.7, 0.2, 0.7], PALETTE.stoneDark, { at: [0, 0.1, 0] });
      b.box([0.24, lift, 0.24], PALETTE.woodLight, { at: [0, lift / 2 + 0.1, 0] });
      for (const s of [-1, 1]) b.box([0.12, 0.85, 0.12], PALETTE.wood, { at: [s * 0.2, 0.5, 0], rot: [0, 0, s * 0.42] }, 0);
      b.box([1.75, 0.2, 0.2], PALETTE.woodLight, { at: [-0.5, lift, 0.02] });
      b.box([0.12, 1.05, 0.12], PALETTE.wood, { at: [-0.4, lift - 0.42, 0], rot: [0, 0, 0.85] }, 0);
      for (const y of [1, lift - 0.85]) b.box([0.28, 0.1, 0.28], PALETTE.iron, { at: [0, y, 0] }, 0);
      // Tambor com a manivela.
      b.cylinder(0.17, 0.17, 0.4, PALETTE.rope, { at: [0, 1.3, 0.24], rot: [Math.PI / 2, 0, 0] }, 10);
      b.cylinder(0.2, 0.2, 0.05, PALETTE.woodDark, { at: [0, 1.3, 0.46], rot: [Math.PI / 2, 0, 0] }, 10);
      b.cylinder(0.14, 0.14, 0.12, PALETTE.iron, { at: [-1.22, lift, 0.14], rot: [Math.PI / 2, 0, 0] }, 10);
      const rope = 1.15;
      b.cylinder(0.03, 0.03, rope, PALETTE.rope, { at: [-1.22, lift - rope / 2, 0.2] }, 5);
      b.cylinder(0.022, 0.022, Math.hypot(1.2, lift - 1.4), PALETTE.rope, { at: [-0.55, (lift + 1.4) / 2, 0.2], rot: [0, 0, Math.atan2(1.2, lift - 1.4)] }, 4);
      b.box([0.16, 0.18, 0.12], PALETTE.red, { at: [-1.22, lift - rope, 0.2] }, 0.03);
      b.add(new TorusGeometry(0.12, 0.035, 5, 8, Math.PI * 1.35), PALETTE.iron, { at: [-1.22, lift - rope - 0.22, 0.2], rot: [0, 0, Math.PI * 0.85] });
    });
    if (level < 3) return;
    // Velas secando na beira do telhado.
    b.cylinder(0.05, 0.05, 3.1, PALETTE.woodLight, { at: [-0.3, eave - 0.02, 1.16], rot: [0, 0, Math.PI / 2] }, 6);
    const [w, r] = [PALETTE.white, PALETTE.red];
    sail(b, [-1.38, eave - 0.05, 1.18], 0.78, 1.15, [w, w, w, w], true);
    sail(b, [-0.52, eave - 0.05, 1.18], 0.78, 0.98, [r, w, r, w]);
    sail(b, [0.38, eave - 0.05, 1.18], 0.78, 1.15, [r, r, r, r], true);
    for (const x of [-1.62, 1.02]) lantern(b, [x, 1.62, 0.98]);
    if (level < 4) return;
    // Mastro com gávea, enxárcias e bandeira.
    const ridge = eave + 0.95;
    b.group({ at: [-0.75, ridge, -0.15] }, () => {
      b.cylinder(0.055, 0.1, 2.5, PALETTE.woodLight, { at: [0, 1.15, 0] }, 8);
      b.box([0.36, 0.22, 0.5], PALETTE.woodDark, { at: [0, 0.02, 0] });
      b.cylinder(0.36, 0.25, 0.34, PALETTE.wood, { at: [0, 1.4, 0] }, 12);
      b.cylinder(0.31, 0.31, 0.02, TAR, { at: [0, 1.57, 0] }, 12);
      b.add(new TorusGeometry(0.35, 0.045, 5, 14), PALETTE.woodLight, { at: [0, 1.57, 0], rot: [Math.PI / 2, 0, 0] });
      b.cylinder(0.28, 0.28, 0.07, PALETTE.woodLight, { at: [0, 1.22, 0] }, 12);
      for (const [x, z] of [[-0.95, 0], [1.3, 0], [0.55, 0.75]] as const) {
        const reach = Math.hypot(x, z);
        const drop = 1.25 + z * 0.75;
        b.group({ at: [x / 2, 1.27 - drop / 2, z / 2], rot: [0, -Math.atan2(z, x), 0] }, () =>
          b.cylinder(0.02, 0.02, Math.hypot(reach, drop), PALETTE.rope, { rot: [0, 0, Math.atan2(reach, drop)] }, 4));
      }
      for (let i = 0; i < 3; i++) b.box([0.74, 0.17, 0.05], i % 2 ? PALETTE.white : PALETTE.red, { at: [0.4, 2.27 - i * 0.165, i % 2 ? 0.02 : 0], rot: [0, -0.15, 0] }, 0);
      ball(b, 0.09, GOLD, { at: [0, 2.44, 0] });
    });
    pennant(b, [1.05, ridge, -0.15], 0.6, PALETTE.yellow);
  },
  apiary: (b, level) => {
    const eave = EXTRA_EAVES.apiary[level - 1]!;
    b.group({ at: [-0.6, 0, -0.27] }, () => {
      walls(b, 2.2, 1.65, 1.7, [HONEY, HONEY_DARK], PALETTE.woodDark);
      if (level > 2) {
        upperFloor(b, 2.2, 1.1, 1.7, 1.85, [PALETTE.yellow, 0xf8cd6e], PALETTE.woodDark);
        // Janela aberta com os potes de mel no peitoril.
        b.box([1.36, 0.66, 0.08], PALETTE.woodDark, { at: [0, 2.47, 0.85] }, 0);
        b.box([1.24, 0.54, 0.08], 0x6b3f1d, { at: [0, 2.47, 0.87] }, 0);
        b.box([1.5, 0.1, 0.34], PALETTE.woodLight, { at: [0, 2.12, 0.98] });
        for (let i = 0; i < 4; i++) honeyJar(b, [-0.48 + i * 0.32, 2.17, 1.02], i % 2 ? 1.15 : 1);
        for (const s of [-1, 1]) b.box([0.26, 0.68, 0.06], PALETTE.red, { at: [s * 0.84, 2.47, 0.9] }, 0);
      }
      gableRoof(b, 2.2, 1.7, eave, 0.85, [PALETTE.red, PALETTE.roofDark]);
      b.box([0.62, 1.15, 0.1], PALETTE.woodDark, { at: [-0.5, 0.78, 0.87] });
      b.box([0.48, 1.02, 0.1], PALETTE.woodLight, { at: [-0.5, 0.74, 0.9] }, 0.03);
      b.cylinder(0.12, 0.12, 0.04, GOLD, { at: [-0.5, 1, 0.95], rot: [Math.PI / 2, 0, 0] }, 6);
      ball(b, 0.04, GOLD, { at: [-0.34, 0.66, 0.97] });
      // Janela em favo.
      b.cylinder(0.36, 0.36, 0.08, PALETTE.woodDark, { at: [0.45, 1.12, 0.87], rot: [Math.PI / 2, 0, 0] }, 6);
      b.cylinder(0.28, 0.28, 0.1, GOLD, { at: [0.45, 1.12, 0.88], rot: [Math.PI / 2, 0, 0] }, 6);
      for (const a of [0, 1, 2]) b.box([0.04, 0.5, 0.04], PALETTE.woodDark, { at: [0.45, 1.12, 0.94], rot: [0, 0, (a * Math.PI) / 3] }, 0);
    });
    hive(b, -1.55, 1.2, PALETTE.pink, 0.15);
    hive(b, 0.48, 1.2, SKY, -0.1);
    hive(b, 1.3, 0.42, PALETTE.white, -0.2);
    blooms(b, [-0.55, 0, 0.82], [PALETTE.yellow, PALETTE.white, PALETTE.yellow]);
    blooms(b, [-1.98, 0, 0.75], [PALETTE.red, PALETTE.yellow, PALETTE.white]);
    blooms(b, [0.82, 0, 0.1], [PALETTE.yellow, PALETTE.red, PALETTE.white]);
    if (level < 2) return;
    skep(b, 1.4, 1.12);
    hive(b, 2.05, 0.1, PALETTE.yellow, -0.2);
    hive(b, 2.1, 0.95, 0x9fd8b0, -0.25);
    for (const [x, z, colors] of [
      [-1.02, 1.3, [PALETTE.white, PALETTE.yellow, PALETTE.pink]],
      [0.95, 1.34, [PALETTE.red, PALETTE.pink, PALETTE.yellow]], [1.8, 1.32, [0xb07fd6, PALETTE.white, PALETTE.yellow]],
      [-1.98, 0.1, [0xb07fd6, PALETTE.pink, PALETTE.white]],
    ] as const) blooms(b, [x, 0, z], colors);
    flowerBox(b, [-0.15, 0.72, 0.7], 0.75, [PALETTE.red, PALETTE.white]);
    if (level < 3) return;
    awning(b, [-0.6, 1.86, 0.86], 2.2, 0.5, [PALETTE.cream, PALETTE.red], 0.35);
    if (level < 4) return;
    // A rainha do telhado.
    const ridge = eave + 0.85;
    b.group({ at: [-0.68, ridge + 0.72, -0.12], rot: [0, -0.98, 0.1], scale: [1.08, 1.08, 1.08] }, () => bee(b));
    // Mel escorrendo da cumeeira.
    b.group({ at: [-0.6, ridge - 0.02, -0.27] }, () => {
      const slope = Math.atan2(0.85, 1.15);
      for (let i = 0; i < 5; i++) {
        const long = [0.38, 0.66, 0.45, 0.78, 0.42][i]!;
        b.group({ at: [-0.58 + i * 0.26, 0.09, 0.06], rot: [slope, 0, 0] }, () => {
          b.box([0.26, 0.09, long], AMBER, { at: [0, 0, long / 2] }, 0);
          ball(b, 0.119, AMBER, { at: [0, 0.005, long], scale: [1.08, 0.5, 1.2] });
        });
      }
    });
  },
  observatory: (b, level) => {
    const eave = EXTRA_EAVES.observatory[level - 1]!;
    const radius = 1.12;
    b.group({ at: [0, 0, 0.08] }, () => {
      b.cylinder(radius + 0.16, radius + 0.24, 0.24, PALETTE.stoneDark, { at: [0, 0.1, 0] }, 18);
      for (let i = 0; i < 16; i++) onTower(b, radius + 0.1, (i / 16) * TAU, 0.3, () => b.box([0.42, 0.2, 0.18], i % 2 ? PALETTE.stone : 0xcfcabd, {}, 0.05));
      b.cylinder(radius, radius + 0.06, eave, PALETTE.white, { at: [0, eave / 2, 0] }, 24);
      // Faixa azul com estrelas.
      b.cylinder(radius + 0.04, radius + 0.04, 0.42, PALETTE.blue, { at: [0, 1.62, 0] }, 24);
      for (const y of [1.39, 1.85]) b.cylinder(radius + 0.07, radius + 0.07, 0.07, PALETTE.cream, { at: [0, y, 0] }, 24);
      for (const a of [-1.15, -0.55, 0, 0.55, 1.15]) onTower(b, radius + 0.05, a, 1.62, () => star(b, 0.14));
      // Porta azul em arco, com degraus.
      onTower(b, radius, -0.28, 0, () => {
        b.box([0.74, 0.95, 0.16], PALETTE.stone, { at: [0, 0.62, 0] });
        b.cylinder(0.37, 0.37, 0.16, PALETTE.stone, { at: [0, 1, 0], rot: [Math.PI / 2, 0, 0] }, 14);
        b.box([0.52, 0.9, 0.16], PALETTE.blue, { at: [0, 0.6, 0.04] }, 0.02);
        b.cylinder(0.26, 0.26, 0.16, PALETTE.blue, { at: [0, 1, 0.04], rot: [Math.PI / 2, 0, 0] }, 14);
        b.box([0.05, 1, 0.02], NAVY, { at: [0, 0.68, 0.125] }, 0);
        ball(b, 0.05, GOLD, { at: [0.1, 0.65, 0.14] });
        b.box([0.9, 0.2, 0.34], 0xcfcabd, { at: [0, 0.1, 0.28] });
        b.box([0.7, 0.14, 0.2], PALETTE.stone, { at: [0, 0.27, 0.2] });
      });
      for (const a of [0.62, 1.4, -1.25]) onTower(b, radius, a, 0.95, () => porthole(b, 0.24));
      const gold = level > 3;
      dome(b, [0, eave, 0], gold ? 1.2 : 1.08, gold ? [GOLD, 0xf2b02e] : [PALETTE.blue, DEEP_BLUE], gold ? PALETTE.white : GOLD, gold ? 1.42 : 1);
      if (level < 2) return;
      // Varanda em volta, apoiada em mãos-francesas, com lanternas nos postes.
      const [deck, reach] = [2.06, 1.5];
      b.cylinder(reach + 0.02, reach - 0.06, 0.13, PALETTE.woodLight, { at: [0, deck, 0] }, 24);
      b.cylinder(reach + 0.05, reach + 0.05, 0.06, PALETTE.blue, { at: [0, deck - 0.03, 0] }, 24);
      const posts = 16;
      for (let i = 0; i < posts; i++) {
        const a = ((i + 0.5) / posts) * TAU;
        onTower(b, reach - 0.06, a, deck + 0.3, () => {
          b.box([0.07, 0.52, 0.07], PALETTE.white, {}, 0);
          b.box([0.6, 0.07, 0.08], PALETTE.blue, { at: [0, 0.26, 0] }, 0);
          b.box([0.6, 0.04, 0.04], PALETTE.white, { at: [0, 0.02, 0] }, 0);
        });
        if (i % 2 === 0 || Math.cos(a) < 0) continue;
        onTower(b, reach - 0.06, a, deck + 0.62, () => lantern(b, [0, 0.12, 0]));
      }
      for (const a of [-1.3, -0.75, 0.2, 0.75, 1.3]) onTower(b, radius + 0.1, a, 1.88, () => b.box([0.1, 0.12, 0.42], PALETTE.woodDark, { at: [0, 0, 0.05] }, 0));
      if (level < 3) return;
      // Mais um andar, com janelas altas e outra faixa azul.
      b.cylinder(radius + 0.04, radius + 0.04, 0.2, PALETTE.blue, { at: [0, eave - 0.18, 0] }, 24);
      for (const a of [-1.15, -0.4, 0.4, 1.15]) {
        onTower(b, radius, a, 2.72, () => {
          b.box([0.42, 0.62, 0.08], PALETTE.blue, {}, 0);
          b.box([0.3, 0.5, 0.11], PALETTE.glass, {}, 0);
          b.box([0.04, 0.5, 0.13], PALETTE.blue, {}, 0);
        });
      }
      if (level < 4) return;
      for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) onTower(b, radius + 0.08, a, eave - 0.18, () => star(b, 0.12));
      pennant(b, [0, eave + 1.2, 0], 0.75, PALETTE.blue);
    });
    // Arbustos aos pés da torre.
    for (const [x, z, color] of [[-1.35, 0.75, PALETTE.white], [1.3, 0.85, PALETTE.yellow]] as const) blooms(b, [x, 0, z], [color, color, PALETTE.pink]);
  },
};
