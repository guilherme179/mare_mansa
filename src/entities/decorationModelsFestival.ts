import { CylinderGeometry, TorusGeometry } from 'three';
import { PALETTE } from '../config/palette';
import type { DecorationId } from '../data/decorations';
import type { ShapeBuilder, Vec3 } from '../render/ShapeBuilder';
import { GOLD, bunting, facets } from './buildingParts';
import { leaf } from './cropModels';
import type { DecorationPose } from './decorationModels';
import { TAU, around, flower, gores, lathe, orb, tube, tuft } from './decorationParts';
import { hullBand, type HullShape } from './hull';

type Draw = (b: ShapeBuilder) => void;
export type PrizeId = Extract<DecorationId, 'lightraft' | 'puppet' | 'lanterntree' | 'cauldron' | 'bonfire' | 'kites' | 'flowerclock' | 'trophy' | 'seatree'>;

const DARK = 0x2d2019;
const SOIL = 0x8a5a3c;
const STONE_LIGHT = 0xcfcabd;
const GOLD_DARK = 0xe09a2a;
const GOLD_LIGHT = 0xffe08a;
const ORANGE = 0xf0893a;
const FLAME = [0xec5a35, 0xff9a3a, 0xffd65c] as const;
const PURPLE = 0x9b7fd1;
/** Madeira lavada pelo mar. */
const DRIFTWOOD = 0xcdb696;
const { leaf: LEAF, leafLight: LEAF_LIGHT, pine: PINE, pink: PINK, yellow: YELLOW, red: RED, teal: TEAL, blue: BLUE, white: WHITE, cream: CREAM, stone: STONE, stoneDark: STONE_DARK, rope: ROPE, woodDark: WOOD_DARK, wood: WOOD, woodLight: WOOD_LIGHT } = PALETTE;
const { shallow: WATER, foam: FOAM } = PALETTE.water;

/** Ponto em volta do eixo: o ângulo 0 olha para a frente e cresce para a direita. */
const polar = (a: number, r: number, y: number): Vec3 => [Math.sin(a) * r, y, Math.cos(a) * r];

/** Fita que passa pelos pontos, com a largura na direção `side`. */
function ribbon(b: ShapeBuilder, points: readonly Vec3[], side: Vec3, color: number): void {
  const edge = ([x, y, z]: Vec3, s: number): Vec3 => [x + side[0] * s, y + side[1] * s, z + side[2] * s];
  facets(b, color, points.slice(1).map((q, i) => [edge(points[i]!, -1), edge(q, -1), edge(q, 1), edge(points[i]!, 1)]));
}

/** Estrela fofa de cinco pontas, virada para a frente. */
function star(b: ShapeBuilder, radius: number, color: number, shade: number, at: Vec3, waist = 0.5, depth = 0.3): void {
  const tip = (i: number): Vec3 => {
    const [a, r] = [(i / 10) * TAU, i % 2 ? radius * waist : radius];
    return [Math.sin(a) * r, Math.cos(a) * r, 0];
  };
  for (const z of [1, -1]) {
    const face = (odd: number): Vec3[][] => [0, 1, 2, 3, 4].map((k) => {
      const [p, q] = [tip(k * 2 + odd), tip(k * 2 + odd + 1)];
      return z > 0 ? [[0, 0, radius * depth], q, p] : [[0, 0, -radius * depth], p, q];
    });
    facets(b, color, face(1), { at });
    facets(b, shade, face(0), { at });
  }
}

/** Babado em zigue-zague, de cima para a beira. */
function frill(b: ShapeBuilder, [r0, y0]: readonly [number, number], [r1, y1]: readonly [number, number], count: number, colors: readonly number[], at: Vec3 = [0, 0, 0]): void {
  colors.forEach((color, c) => facets(b, color, Array.from({ length: count / colors.length }, (_, k) => {
    const i = k * colors.length + c;
    const corner = (n: number, r: number, y: number): Vec3 => polar((n / count) * TAU, r, y);
    const [w0, w1] = [i % 2 ? r1 : r1 * 0.86, i % 2 ? r1 * 0.86 : r1];
    return [corner(i, r0, y0), corner(i, w0, y1), corner(i + 1, w1, y1), corner(i + 1, r0, y0)];
  }), { at }));
}

const SAIL = { x: -0.42, low: 0.62, high: 2.5, reach: 1.34 };

/** Ponto da vela: `t` sobe pelo mastro e `s` vai do mastro à beira solta. */
function sailPoint(t: number, s: number): Vec3 {
  const width = SAIL.reach * (1 - t) ** 0.72;
  const y = SAIL.low + (SAIL.high - SAIL.low) * t + s * width * 0.16;
  return [s * width, y, Math.sin(s * Math.PI * 0.8) * 0.24 * (1 - t * 0.7)];
}

const PUPPET = { head: 2.3, radius: 0.5, skin: 0xd99a68 };

/** Ponto do rosto do boneco, um pouco acima da pele. */
const face = (yaw: number, pitch: number, lift = 0): Vec3 => {
  const r = PUPPET.radius + lift;
  return [Math.sin(yaw) * Math.cos(pitch) * r, Math.sin(pitch) * r * 1.04, Math.cos(yaw) * Math.cos(pitch) * r];
};

/** Lanterna de papel pendurada em `at`: beiras na cor cheia e o meio aceso. */
function paperLantern(b: ShapeBuilder, at: Vec3, r: number, h: number, cord: number, [edge, glow]: readonly [number, number]): void {
  b.group({ at: [at[0], at[1] - cord - h / 2, at[2]] }, () => {
    b.box([0.024, cord + 0.05, 0.024], WOOD_DARK, { at: [0, h / 2 + cord / 2, 0] }, 0);
    gores(b, [[r * 0.5, h * 0.46], [r * 0.93, h * 0.2]], 8, [edge]);
    gores(b, [[r * 0.93, h * 0.2], [r, 0], [r * 0.93, -h * 0.2]], 8, [glow]);
    gores(b, [[r * 0.93, -h * 0.2], [r * 0.5, -h * 0.46]], 8, [edge]);
    b.cylinder(r * 0.42, r * 0.5, h * 0.1, GOLD_DARK, { at: [0, h * 0.5, 0] }, 5);
    b.cone(r * 0.48, h * 0.1, GOLD_DARK, { at: [0, -h * 0.5, 0], rot: [Math.PI, 0, 0] }, 5);
    b.cone(0.04, 0.17, edge, { at: [0, -h * 0.5 - 0.08, 0] }, 4);
  });
}

/** Labareda: engrossa embaixo e entorta na ponta. */
function flame(b: ShapeBuilder, a: number, r: number, height: number, girth: number, color: number): void {
  const [x, , z] = polar(a, r, 0);
  const [tx, , tz] = polar(a + 0.9, r * 0.55, 0);
  const [mx, , mz] = polar(a - 0.25, r * 1.12, 0);
  tube(b, [[x * 0.8, 0, z * 0.8], [mx, height * 0.35, mz], [tx, height, tz]], [girth * 0.7, girth, girth * 0.62, 0.012], color, 5, 5);
}

const CLOCK = { tilt: 0.5, center: 0.62, radius: 1.3 };
/** Lugar no mostrador: ângulo do relógio (0 é o meio-dia), raio e altura sobre a terra. */
const dial = (a: number, r: number, y: number): Vec3 => [Math.sin(a) * r, y, -Math.cos(a) * r];
/** O mesmo lugar, visto de fora do mostrador inclinado. */
function onSlope([x, y, z]: Vec3): Vec3 {
  const [c, s] = [Math.cos(CLOCK.tilt), Math.sin(CLOCK.tilt)];
  return [x, CLOCK.center + y * c - z * s, y * s + z * c];
}

/** Presente com laço. */
function gift(b: ShapeBuilder, [x, z]: readonly [number, number], [w, h, d]: Vec3, turn: number, color: number, bow: number): void {
  b.group({ at: [x, 0.06, z], rot: [0, turn, 0] }, () => {
    b.box([w, h, d], color, { at: [0, h / 2, 0] }, 0);
    b.box([w * 0.2, h + 0.02, d + 0.02], bow, { at: [0, h / 2, 0] }, 0);
    b.box([w + 0.02, h + 0.02, d * 0.2], bow, { at: [0, h / 2, 0] }, 0);
    for (const s of [-1, 1]) orb(b, 0.085, bow, { at: [s * 0.07, h + 0.05, 0], rot: [0, 0, s * 0.5], scale: [1, 0.62, 0.6] }, 6, 3);
  });
}

/** Concha em leque, de frente para quem olha. */
function shell(b: ShapeBuilder, at: Vec3, turn: number, size: number, colors: readonly [number, number]): void {
  const rib = (i: number): Vec3 => {
    const a = (i / 6 - 0.5) * 2.5;
    const r = size * (i % 2 ? 1 : 0.88);
    return [Math.sin(a) * r, Math.cos(a) * r - size * 0.4, 0];
  };
  const hinge: Vec3 = [0, -size * 0.55, size * 0.12];
  b.group({ at, rot: [0, turn, 0] }, () => {
    for (const c of [0, 1]) {
      facets(b, colors[c]!, [0, 1, 2].flatMap((k) => {
        const [p, q] = [rib(k * 2 + c), rib(k * 2 + c + 1)];
        const crest: Vec3 = [(p[0] + q[0]) * 0.3, (p[1] + q[1]) * 0.3, size * 0.5];
        return [[hinge, q, crest], [crest, q, p], [hinge, crest, p]];
      }));
    }
  });
}

const LANTERN_PIVOT = 2.6;
/** Galhos da árvore das lanternas: por onde passam e o que penduram (ponto, corda, tamanho). */
const LANTERN_BRANCHES: readonly { points: readonly Vec3[]; hang: readonly (readonly [number, number, number])[] }[] = [
  { points: [[0.02, 1.4, 0], [0.52, 2.08, 0.2], [1.05, 2.5, 0.4], [1.5, 2.86, 0.5]], hang: [[2, 0.1, 0.27], [3, 0.14, 0.25]] },
  { points: [[0, 1.3, 0], [-0.5, 2.05, 0.24], [-0.98, 2.64, 0.46], [-1.46, 3.02, 0.6]], hang: [[2, 0.08, 0.25], [3, 0.12, 0.28]] },
  { points: [[0, 1.55, 0.02], [0.02, 2.2, 0.36], [0.12, 2.58, 0.8], [0.14, 2.84, 1.25]], hang: [[3, 0.12, 0.28]] },
  { points: [[0.02, 1.6, 0], [-0.14, 2.35, -0.08], [-0.42, 2.98, 0.06], [-0.66, 3.5, 0.12]], hang: [[2, 0.1, 0.24], [3, 0.12, 0.26]] },
  { points: [[0.04, 1.55, 0], [0.26, 2.4, -0.1], [0.56, 3, -0.06], [0.92, 3.42, -0.04]], hang: [[3, 0.12, 0.28]] },
  { points: [[0.02, 1.45, -0.02], [-0.3, 2.15, -0.42], [-0.72, 2.66, -0.85], [-1.05, 3, -1.05]], hang: [[3, 0.14, 0.26]] },
  { points: [[0.04, 1.5, -0.02], [0.42, 2.2, -0.4], [0.78, 2.66, -0.8], [1.12, 3, -1.02]], hang: [[3, 0.16, 0.26]] },
];

const KITES = { pole: 3.2 };
const PINE_TREE = { tiers: 5, base: 0.42, step: 0.46, wide: 1.12, shrink: 0.185 };

/** Quanto a taça sobe, para o pé fino aparecer. */
const TROPHY_LIFT = 0.14;
const HULL: HullShape = { length: 1, beam: 0.42, depth: 0.24, sheer: 0.09 };

/** Prêmios das festas. */
export const FESTIVAL_DECORATIONS: Record<PrizeId, { body: Draw; moving?: [Draw, DecorationPose] }> = {
  lightraft: {
    body(b) {
      // A jangada descansa na areia, em dois roletes de coqueiro, com a espuma chegando.
      orb(b, 1, PALETTE.sand, { scale: [1.42, 0.17, 0.68] }, 16, 5);
      for (const x of [-0.62, 0.62]) b.cylinder(0.11, 0.11, 1.24, 0xa87548, { at: [x, 0.17, 0], rot: [Math.PI / 2, 0, 0] }, 7);
      for (let i = 0; i < 6; i++) {
        const z = (i - 2.5) * 0.195;
        const length = 2.2 - Math.abs(i - 2.5) * 0.12;
        b.cylinder(0.1, 0.1, length, i % 2 ? WOOD : WOOD_LIGHT, { at: [0.02, 0.37, z], rot: [0, 0, Math.PI / 2] }, 7);
        b.cylinder(0.072, 0.072, length + 0.02, CREAM, { at: [0.02, 0.37, z], rot: [0, 0, Math.PI / 2] }, 5);
      }
      for (const x of [-0.78, 0.78]) {
        b.box([0.12, 0.09, 1.16], WOOD_DARK, { at: [x, 0.49, 0] }, 0.03);
        for (const z of [-0.39, 0, 0.39]) b.box([0.17, 0.07, 0.09], ROPE, { at: [x, 0.52, z] }, 0);
      }
      // Mastro com ponta dourada e a corda da vela.
      b.cylinder(0.035, 0.055, 2.25, WOOD_DARK, { at: [SAIL.x, 1.55, -0.12] }, 6);
      orb(b, 0.075, GOLD, { at: [SAIL.x, 2.7, -0.12] }, 7, 5);
      // Flores brancas pelas bordas, com folhas por baixo.
      const beds: readonly (readonly [number, number, number])[] = [
        [-0.98, 0.3, 0.14], [-0.98, 0.02, 0.15], [-0.95, -0.28, 0.13], [-0.6, 0.46, 0.13], [-0.32, 0.5, 0.15], [0.34, 0.5, 0.14], [0.62, 0.46, 0.13],
        [0.99, 0.28, 0.15], [1, -0.02, 0.14], [0.95, -0.3, 0.14], [-0.2, -0.46, 0.14], [0.26, -0.47, 0.13],
      ];
      beds.forEach(([x, z, r], i) => {
        if (i % 2 === 0) tuft(b, 0.18, i % 4 ? LEAF : LEAF_LIGHT, [x, 0.49, z], [1.2, 0.6, 1.1]);
        flower(b, [x, 0.6 + (i % 3) * 0.03, z], r, WHITE, [0.45, 0, -x * 0.3]);
      });
      // Velas em copos coloridos.
      const cups = [[-0.7, 0.1, TEAL], [-0.16, 0.24, PINK], [0.06, 0.46, YELLOW], [0.36, 0.16, BLUE], [0.7, 0.12, 0xf07a5c], [-0.62, -0.26, PURPLE]] as const;
      cups.forEach(([x, z, color], i) => {
        const h = i % 2 ? 0.19 : 0.25;
        b.cylinder(0.115, 0.09, h, color, { at: [x, 0.47 + h / 2, z] }, 7);
        b.cylinder(0.092, 0.092, 0.02, 0xfff0c0, { at: [x, 0.475 + h, z] }, 6);
        orb(b, 0.075, 0xffb43d, { at: [x, 0.58 + h, z], scale: [0.85, 1.7, 0.85] }, 5, 4);
        orb(b, 0.043, 0xfff3b8, { at: [x, 0.575 + h, z + 0.042], scale: [0.85, 1.5, 0.85] }, 4, 3);
      });
      // Espuma e uma concha na areia.
      for (const [x, z, r] of [[-1.14, 0.38, 0.13], [-0.88, 0.54, 0.15], [-0.52, 0.64, 0.12], [1.2, 0.3, 0.1]] as const) orb(b, r, FOAM, { at: [x, 0.05, z], scale: [1.5, 0.5, 1] }, 7, 3);
      shell(b, [0.62, 0.17, 0.69], 0.2, 0.13, [PINK, 0xffc2cd]);
    },
    moving: [
      (b) => {
        const [rows, columns] = [8, 5];
        for (let i = 0; i < rows; i++) {
          const color = i === 1 ? 0x8fcfe6 : i === 2 ? WHITE : i === 3 ? 0x8fcfe6 : 0xfffaea;
          facets(b, color, Array.from({ length: columns }, (_, k) => {
            const [t0, t1, s0, s1] = [i / rows, (i + 1) / rows, k / columns, (k + 1) / columns];
            return [sailPoint(t0, s0), sailPoint(t0, s1), sailPoint(t1, s1), sailPoint(t1, s0)];
          }));
        }
        // Retranca, argolas e uma fita na ponta do mastro.
        b.cylinder(0.026, 0.026, 1.44, WOOD, { at: [0.67, SAIL.low + 0.08, 0.02], rot: [0, 0, -Math.PI / 2 + 0.16] }, 5);
        for (let i = 0; i < 5; i++) b.add(new TorusGeometry(0.065, 0.016, 3, 6), ROPE, { at: [0, 0.75 + i * 0.36, 0], rot: [Math.PI / 2, 0, 0] });
        ribbon(b, [[0, 2.58, 0], [0.18, 2.62, 0.05], [0.36, 2.56, 0], [0.54, 2.62, -0.04]], [0, 0.05, 0], TEAL);
      },
      (part, time) => {
        part.position.set(SAIL.x, 0, -0.12);
        part.rotation.y = -0.38 + Math.sin(time * 0.9) * 0.07;
        part.scale.z = 1 + Math.sin(time * 1.4) * 0.35;
      },
    ],
  },
  puppet: {
    body(b) {
      // Palquinho redondo, listrado, com confete.
      around(16, (a, i) => b.add(new CylinderGeometry(0.885, 0.95, 0.45, 1, 1, true, a, TAU / 16), [RED, YELLOW, TEAL, CREAM][i % 4]!, { at: [0, -0.05, 0] }));
      b.cylinder(0.94, 0.94, 0.06, GOLD, { at: [0, 0.185, 0] }, 16);
      b.cylinder(0.87, 0.87, 0.03, WOOD_LIGHT, { at: [0, 0.21, 0] }, 16);
      around(8, (a, i) => b.box([0.08, 0.015, 0.08], [PINK, TEAL, YELLOW, BLUE, RED][i % 5]!, { at: polar(a, 0.66 + (i % 3) * 0.07, 0.235), rot: [0, i, 0] }, 0));
      b.cylinder(0.055, 0.055, 0.5, WOOD, { at: [0, 0.4, 0] }, 6);
    },
    moving: [
      (b) => {
        const { head, skin } = PUPPET;
        const coats = [TEAL, YELLOW, PINK, PURPLE] as const;
        for (const x of [-0.17, 0.17]) orb(b, 0.16, RED, { at: [x, 0.1, 0.16], scale: [0.85, 0.62, 1.5] }, 8, 5);
        // Camisolão em gomos, com babados na barra, na cintura e na gola.
        gores(b, [[0.42, 1.56], [0.4, 1.2], [0.5, 0.75], [0.64, 0.24]], 12, coats);
        frill(b, [0.63, 0.32], [0.76, 0.1], 24, [CREAM, RED]);
        frill(b, [0.5, 0.8], [0.62, 0.62], 20, [CREAM, 0xffa9b9]);
        b.add(new TorusGeometry(0.42, 0.055, 3, 12), GOLD, { at: [0, 1.17, 0], rot: [Math.PI / 2, 0, 0] });
        lathe(b, TEAL, [[0.42, 1.55], [0.36, 1.7], [0.16, 1.78]], 12);
        frill(b, [0.16, 1.84], [0.5, 1.68], 20, [YELLOW, CREAM]);
        for (const y of [1.33, 1.02]) orb(b, 0.055, RED, { at: [0, y, y > 1.2 ? 0.42 : 0.45] }, 7, 4);
        // Fitas soltas em volta da cintura.
        around(10, (a, i) => {
          const at = (r: number, y: number): Vec3 => polar(a, r, y);
          ribbon(b, [at(0.44, 1.16), at(0.56, 0.95), at(0.63, 0.68), at(0.74, 0.44)], [Math.cos(a) * 0.035, 0, -Math.sin(a) * 0.035], [RED, YELLOW, BLUE, WHITE, LEAF_LIGHT][i % 5]!);
        }, 0.3);
        // Um braço acena e o outro ergue a sombrinha de frevo.
        tube(b, [[-0.32, 1.6, 0], [-0.62, 1.44, 0.04], [-0.82, 1.62, 0.12]], [0.15, 0.17, 0.1], YELLOW, 4, 7);
        orb(b, 0.125, skin, { at: [-0.88, 1.74, 0.15], scale: [0.85, 1.1, 0.7] }, 7, 5);
        for (const [dx, dy] of [[-0.09, 0.1], [0, 0.14], [0.08, 0.1]] as const) orb(b, 0.045, skin, { at: [-0.89 + dx, 1.76 + dy, 0.16], scale: [0.8, 1.4, 0.8] }, 4, 3);
        tube(b, [[0.32, 1.6, 0], [0.68, 1.56, 0.06], [0.88, 1.92, 0.12]], [0.15, 0.17, 0.1], PINK, 4, 7);
        orb(b, 0.125, skin, { at: [0.91, 2.03, 0.13] }, 7, 5);
        for (const [x, y, z, turn] of [[-0.8, 1.61, 0.12, 0.7], [0.86, 1.9, 0.12, -0.45]] as const) {
          b.group({ at: [x, y, z], rot: [0, 0, turn] }, () => frill(b, [0.09, 0.07], [0.2, -0.05], 10, [CREAM, RED]));
        }
        b.group({ at: [0.91, 2.03, 0.13], rot: [0.12, 0, -0.22] }, () => {
          b.cylinder(0.02, 0.02, 0.9, GOLD, { at: [0, 0.33, 0] }, 5);
          gores(b, [[0, 0.88], [0.32, 0.77], [0.54, 0.55]], 8, [RED, YELLOW, BLUE, LEAF_LIGHT]);
                    orb(b, 0.045, GOLD, { at: [0, 0.91, 0] }, 5, 3);
        });
        // A cabeçona: olhos grandes, bochechas e o sorriso de ponta a ponta.
        b.group({ at: [0, head, 0], rot: [-0.2, 0, -0.05] }, () => {
          orb(b, PUPPET.radius, skin, { scale: [1, 1.04, 1] }, 12, 8);
          for (const s of [-1, 1]) {
            orb(b, 0.135, WHITE, { at: face(s * 0.38, 0.1, -0.03), scale: [1, 1.25, 0.6], rot: [0, s * 0.38, 0] }, 8, 5);
            orb(b, 0.09, DARK, { at: face(s * 0.36, 0.09, 0.03), scale: [1, 1.25, 0.6] }, 7, 4);
            orb(b, 0.03, WHITE, { at: face(s * 0.36 - 0.05, 0.18, 0.08) }, 4, 2);
            orb(b, 0.1, 0xe8705f, { at: face(s * 0.75, -0.2, -0.03), scale: [1, 0.85, 0.6], rot: [0, s * 0.75, 0] }, 6, 4);
            tube(b, [face(s * 0.17, 0.54, 0.01), face(s * 0.4, 0.58, 0.02), face(s * 0.66, 0.38, 0.01)], [0.028, 0.036, 0.02], DARK, 2, 4);
            orb(b, 0.1, skin, { at: [s * 0.49, 0, 0], scale: [0.6, 1.1, 0.8] }, 6, 4);
            orb(b, 0.06, GOLD, { at: [s * 0.52, -0.15, 0.02] }, 5, 3);
          }
          orb(b, 0.085, 0xc98455, { at: face(0, -0.06, 0.02), scale: [1.2, 0.9, 0.9] }, 7, 5);
          const upper = (t: number): number => -0.3 + 0.24 * t * t;
          const mouth = (color: number, share: number, lift: number): void => facets(b, color, Array.from({ length: 8 }, (_, i) => {
            const at = (k: number, low: boolean): Vec3 => {
              const t = (k / 8) * 2 - 1;
              return face(t * 0.62, upper(t) - (low ? share * (1 - t * t) : 0), lift);
            };
            return [at(i, true), at(i + 1, true), at(i + 1, false), at(i, false)];
          }));
          mouth(0x8f2f33, 0.36, 0.012);
          mouth(WHITE, 0.15, 0.02);
          // Cabelo cacheado e a cartola torta.
          for (let i = 0; i < 8; i++) {
            const a = 1.05 + (i / 7) * (TAU - 2.1);
            tuft(b, 0.22, i % 2 ? 0x4a3226 : 0x5d4030, polar(a, 0.42, 0.24 + Math.cos(a) * 0.08), [1, 1.15, 1]);
          }
          b.group({ at: [0.04, 0.47, -0.08], rot: [-0.06, 0, -0.14] }, () => {
            b.cylinder(0.48, 0.5, 0.05, RED, { at: [0, 0, 0] }, 14);
            gores(b, [[0.36, 0.42], [0.31, 0.02]], 12, [RED, YELLOW]);
            b.cylinder(0.37, 0.36, 0.03, GOLD, { at: [0, 0.43, 0] }, 12);
            b.add(new CylinderGeometry(0.335, 0.33, 0.1, 12, 1, true), TEAL, { at: [0, 0.08, 0] });
            flower(b, [0.17, 0.16, 0.31], 0.12, PINK, [1.2, 0, -0.4]);
          });
        });
      },
      (part, time) => {
        part.position.y = 0.26;
        part.rotation.set(Math.sin(time * 1.1) * 0.012, Math.sin(time * 0.8) * 0.12, Math.sin(time * 1.6) * 0.035);
      },
    ],
  },
  lanterntree: {
    body(b) {
      const bark = 0x84543f;
      tube(b, [[0, -0.1, 0], [0.08, 0.5, 0.02], [-0.06, 1.1, 0], [0.04, 1.7, 0]], [0.4, 0.27, 0.21, 0.2, 0.15], bark, 6, 8);
      around(5, (a) => tube(b, [polar(a, 0.14, 0.32), polar(a, 0.34, 0.1), polar(a + 0.2, 0.56, -0.04)], [0.13, 0.1, 0.03], bark, 2, 5), 0.5);
      // Galhos abertos, cada um com a ponta virada para o alto.
      LANTERN_BRANCHES.forEach(({ points }, i) => tube(b, points, [0.15, 0.115, 0.08, 0.035], i % 2 ? 0x93604a : bark, 5, 5));
      // Folhinhas nas pontas, sem fechar a copa.
      LANTERN_BRANCHES.forEach(({ points }, i) => {
        const [x, y, z] = points[points.length - 1]!;
        tuft(b, 0.23, i % 2 ? LEAF : LEAF_LIGHT, [x, y + 0.07, z - 0.05], [1.3, 0.62, 1.1]);
        tuft(b, 0.15, i % 2 ? LEAF_LIGHT : LEAF, [x * 0.86, y + 0.12, z * 0.86 - 0.05], [1.2, 0.65, 1]);
        const [mx, my, mz] = points[2]!;
        around(2, (a, k) => b.add(leaf(0.24, 0.17, 0.05, 0.02), k ? LEAF_LIGHT : LEAF, { at: [mx, my + 0.05, mz], rot: [0, a + i * 2, 0.5] }));
      });
      // Pedras no pé e uma lanterna acesa no chão.
      around(5, (a, i) => tuft(b, 0.13 + (i % 3) * 0.02, i % 2 ? STONE : STONE_LIGHT, polar(a, 0.6, 0.02), [1.2, 0.7, 1]), 0.9);
      for (const a of [-0.9, 2.4]) flower(b, polar(a, 0.72, 0.14), 0.09, a < 0 ? WHITE : YELLOW);
      b.group({ at: [0.42, 0, 0.5] }, () => {
        b.cylinder(0.14, 0.16, 0.05, WOOD_DARK, { at: [0, 0.03, 0] }, 6);
        b.cylinder(0.13, 0.13, 0.26, 0xffd26a, { at: [0, 0.18, 0] }, 6);
        for (const a of [0.5, 2.5, 4.5, 5.5]) b.box([0.025, 0.27, 0.025], WOOD_DARK, { at: polar((a / 6) * TAU, 0.13, 0.18) }, 0);
        b.cone(0.2, 0.14, RED, { at: [0, 0.37, 0] }, 6);
      });
    },
    moving: [
      (b) => {
        const papers = [[RED, 0xff9a6b], [ORANGE, 0xffdc7a], [PINK, 0xffc9cf], [TEAL, 0x9be5d2], [PURPLE, 0xd8c4f5], [GOLD, 0xfff0a8], [BLUE, 0xa9d8f5]] as const;
        let n = 0;
        for (const { points, hang } of LANTERN_BRANCHES) {
          for (const [index, cord, size] of hang) {
            const [x, y, z] = points[index]!;
            const long = n % 3 === 2;
            paperLantern(b, [x, y - LANTERN_PIVOT, z], size * (long ? 0.72 : 1), size * (long ? 2.3 : 1.55), cord, papers[n++ % papers.length]!);
          }
        }
      },
      (part, time) => {
        part.position.y = LANTERN_PIVOT;
        part.rotation.set(Math.sin(time * 1.1) * 0.025, Math.sin(time * 0.7) * 0.03, Math.sin(time * 1.4) * 0.03);
      },
    ],
  },
  cauldron: {
    body(b) {
      // Brasa entre as pedras e a lenha por baixo.
      b.cylinder(0.9, 0.98, 0.3, SOIL, { at: [0, -0.11, 0] }, 14);
      b.cylinder(0.6, 0.6, 0.04, 0xff7a32, { at: [0, 0.06, 0] }, 8);
      around(5, (a) => b.cylinder(0.075, 0.085, 0.74, WOOD_DARK, { at: polar(a, 0.62, 0.15), rot: [Math.PI / 2 - 0.12, 0, 0].map((r, i) => (i === 1 ? a : r)) as Vec3 }, 6), 0.63);
      around(6, (a, i) => orb(b, 0.22, i % 2 ? STONE : STONE_DARK, { at: polar(a, 0.6, 0.17), scale: [1.05, 0.95, 0.9], rot: [0, a, 0] }, 6, 4));
      around(6, (a, i) => orb(b, 0.12, FLAME[1 + (i % 2)]!, { at: polar(a, 0.57, 0.24), scale: [0.8, 1.7, 0.8] }, 5, 3), TAU / 12);
      // O caldeirão, com aro grosso, cinta e alças.
      lathe(b, 0x515a63, [[0.3, 0.3], [0.56, 0.4], [0.75, 0.66], [0.8, 0.92], [0.74, 1.14], [0.67, 1.24]], 16);
      lathe(b, 0x7b8690, [[0.67, 1.22], [0.79, 1.28], [0.78, 1.36], [0.67, 1.36], [0.64, 1.24]], 16);
      b.add(new TorusGeometry(0.79, 0.032, 3, 16), 0x7b8690, { at: [0, 0.92, 0], rot: [Math.PI / 2, 0, 0] });
      for (const s of [-1, 1]) b.add(new TorusGeometry(0.15, 0.035, 3, 8), GOLD_DARK, { at: [s * 0.84, 1.06, 0], rot: [0, 0, s * 0.3], scale: [0.7, 1, 1] });
      // Cestos com o que cada um trouxe.
      const basket = (x: number, z: number, r: number): void => {
        for (let i = 0; i < 3; i++) b.add(new CylinderGeometry(r * (0.86 + i * 0.07), r * (0.8 + i * 0.07), 0.09, 9, 1, i < 2), i % 2 ? WOOD : 0xd8a466, { at: [x, 0.045 + i * 0.085, z] });
        b.add(new TorusGeometry(r, 0.032, 3, 9), WOOD_LIGHT, { at: [x, 0.27, z], rot: [Math.PI / 2, 0, 0] });
      };
      basket(-0.68, 0.68, 0.25);
      for (const [dx, dz, y] of [[-0.11, 0.05, 0.32], [0.1, 0.08, 0.32], [0, -0.1, 0.33], [0, 0.03, 0.44]] as const) {
        orb(b, 0.105, y > 0.4 ? ORANGE : RED, { at: [-0.68 + dx, y, 0.68 + dz], scale: [1, 0.88, 1] }, 6, 4);
        around(3, (a) => b.add(leaf(0.09, 0.05, 0.02, 0), LEAF, { at: [-0.68 + dx, y + 0.09, 0.68 + dz], rot: [0, a, 0] }));
      }
      basket(0.72, 0.62, 0.24);
      for (const [dx, dz, lean] of [[-0.08, 0.02, 0.25], [0.02, 0.08, -0.1], [0.09, -0.02, -0.35]] as const) {
        b.cone(0.07, 0.36, ORANGE, { at: [0.72 + dx, 0.34, 0.62 + dz], rot: [Math.PI + 0.15, 0, lean] }, 6);
        for (const s of [-1, 0, 1]) b.add(leaf(0.24, 0.09, 0.05, 0), s ? LEAF : LEAF_LIGHT, { at: [0.72 + dx - lean * 0.18, 0.5, 0.62 + dz], rot: [0, s * 1.2, 1.25 + s * 0.25] });
      }
      // Limões rolados na frente e mandiocas encostadas do lado.
      orb(b, 0.09, LEAF_LIGHT, { at: [0.36, 0.1, 1.02] }, 6, 4);
      orb(b, 0.085, LEAF_LIGHT, { at: [0.2, 0.09, 1.09] }, 6, 4);
      for (const [x, lean] of [[-1.02, 0.3], [-0.92, 0.12]] as const) tube(b, [[x, 0.04, 0.2], [x + lean * 0.3, 0.3, 0.12], [x + lean * 0.6, 0.55, 0.06]], [0.03, 0.09, 0.05], 0x9a6a48, 3, 5);
    },
    moving: [
      (b) => {
        // O caldo gira com a colher; o vapor em espiral parece subir.
        b.cylinder(0.655, 0.655, 0.04, 0xff9a3f, { at: [0, 0, 0] }, 16);
        for (const [a, r] of [[0.4, 0.42], [2.5, 0.42], [4.5, 0.44]] as const) tube(b, [polar(a, r, 0.018), polar(a + 0.55, r + 0.02, 0.026), polar(a + 1.1, r - 0.05, 0.018)], [0.01, 0.035, 0.01], 0xffcf7a, 3, 4);
        around(4, (a, i) => b.cylinder(0.085, 0.085, 0.05, i % 2 ? 0xffc04d : 0xe8553a, { at: polar(a, 0.44, 0.035), rot: [0.15, 0, 0.1] }, 6), 0.2);
        for (const a of [1, 3.3, 5.4]) orb(b, 0.09, 0xffe9b0, { at: polar(a, 0.3, 0.02), scale: [1.2, 0.7, 1] }, 6, 4);
        for (const [a, r] of [[0.75, 0.52], [2, 0.5], [2.9, 0.36], [4.1, 0.5], [5, 0.5]] as const) b.add(leaf(0.15, 0.1, 0.03, 0), LEAF_LIGHT, { at: polar(a, r, 0.04), rot: [0, a * 2, 0] });
        for (const [a, r, k] of [[1.5, 0.5, 0.08], [3.8, 0.28, 0.07]] as const) orb(b, k, 0xffd089, { at: polar(a, r, 0.025) }, 6, 3);
        // Colher de pau.
        tube(b, [[0.1, -0.02, 0.05], [0.42, 0.5, -0.05], [0.74, 1.02, -0.14]], [0.045, 0.045, 0.06], WOOD_LIGHT, 3, 6);
        orb(b, 0.17, WOOD, { at: [0.08, 0.02, 0.06], scale: [1.1, 0.55, 0.85] }, 8, 5);
        for (let i = 0; i < 7; i++) {
          const k = i / 6;
          orb(b, 0.05 + Math.sin(0.5 + k * 2.4) * 0.115, i % 2 ? 0xfdf8ec : 0xf4efe6, { at: polar(2.6 + i * 1.05, 0.2 - k * 0.06, 0.24 + k * 1.05), scale: [1.2, 0.9, 1.2] }, 6, 4);
        }
      },
      (part, time) => {
        part.position.y = 1.29;
        part.rotation.y = -time * 0.55;
      },
    ],
  },
  bonfire: {
    body(b) {
      b.cylinder(0.92, 1, 0.3, 0xc99a62, { at: [0, -0.12, 0] }, 14);
      b.cylinder(0.62, 0.62, 0.03, 0x6b4a3a, { at: [0, 0.04, 0] }, 12);
      around(11, (a, i) => orb(b, 0.15 + (i % 3) * 0.015, [STONE, STONE_LIGHT, STONE_DARK][i % 3]!, { at: polar(a, 0.86, 0.08), scale: [1.15, 0.85, 0.95], rot: [0, a, 0] }, 7, 3));
      // Miolo em brasa, que aparece entre as toras.
      b.cylinder(0.24, 0.32, 0.86, FLAME[0], { at: [0, 0.46, 0] }, 8);
      b.cylinder(0.26, 0.34, 0.3, FLAME[1], { at: [0, 0.3, 0] }, 8);
      for (let k = 0; k < 6; k++) {
        const [half, spread] = [0.66 - k * 0.045, 0.39 - k * 0.034];
        for (const s of [-1, 1]) {
          const at: Vec3 = k % 2 ? [s * spread, 0.13 + k * 0.15, 0] : [0, 0.13 + k * 0.15, s * spread];
          const rot: Vec3 = k % 2 ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2];
          b.cylinder(0.092, 0.092, half * 2, (k + s) % 4 ? WOOD : 0x945c3a, { at, rot }, 7);
          b.cylinder(0.066, 0.066, half * 2 + 0.02, 0xf0c994, { at, rot }, 5);
        }
      }
      // Dois pauzinhos com as bandeirinhas.
      for (const x of [-1, 1]) {
        b.cylinder(0.035, 0.05, 2.95, WOOD_DARK, { at: [x, 1.38, -0.36] }, 5);
        orb(b, 0.075, GOLD, { at: [x, 2.88, -0.36] }, 6, 4);
      }
      bunting(b, [-1, 2.8, -0.36], [1, 2.8, -0.36], 0.24);
      // Milho no espeto, assando na beirada.
      for (const [x, lean] of [[-0.36, 0.2], [0.4, -0.25]] as const) {
        b.group({ at: [x, 0.05, 0.98], rot: [-0.42, 0, lean] }, () => {
          b.cylinder(0.015, 0.015, 0.4, WOOD_LIGHT, { at: [0, 0.18, 0] }, 4);
          orb(b, 0.075, YELLOW, { at: [0, 0.44, 0], scale: [1, 2, 1] }, 6, 4);
          for (const s of [-1, 1]) b.add(leaf(0.24, 0.1, 0.03, 0), LEAF_LIGHT, { at: [0, 0.3, 0], rot: [0, s > 0 ? 0 : Math.PI, 1.1] });
        });
      }
    },
    moving: [
      (b) => {
        flame(b, 0.6, 0.05, 1.5, 0.3, FLAME[0]);
        around(3, (a, i) => flame(b, a, 0.27, 1.02 + (i % 2) * 0.16, 0.19, FLAME[0]), 0.9);
        around(5, (a, i) => flame(b, a, 0.32, 0.76 + (i % 2) * 0.2, 0.17, FLAME[1]), 0.45);
        around(6, (a, i) => flame(b, a, 0.41, 0.42 + (i % 3) * 0.1, 0.125, FLAME[2]), 0);
        // Fagulhas.
        for (const [a, r, y] of [[0.4, 0.34, 1.3], [2.3, 0.3, 1.5], [4.2, 0.36, 1.25]] as const) tuft(b, 0.035, FLAME[2], polar(a, r, y));
      },
      (part, time) => {
        part.position.y = 0.86;
        part.scale.set(1 + Math.sin(time * 5.3) * 0.03, 1 + Math.sin(time * 6.1) * 0.05 + Math.sin(time * 9.7) * 0.03, 1 - Math.sin(time * 5.3) * 0.03);
        part.rotation.set(Math.sin(time * 2.1) * 0.03, Math.sin(time * 1.3) * 0.3, Math.sin(time * 2.7) * 0.04);
      },
    ],
  },
  kites: {
    body(b) {
      // Base de pedra com flores e o carretel da linha.
      b.cylinder(0.5, 0.58, 0.5, STONE_DARK, { at: [0, -0.1, 0] }, 10);
      b.cylinder(0.42, 0.48, 0.16, STONE_LIGHT, { at: [0, 0.22, 0] }, 10);
      for (let i = 0; i < 9; i++) {
        const [low, piece] = [0.28, (KITES.pole - 0.28) / 9];
        b.add(new CylinderGeometry(0.09 - (i + 1) * 0.0035, 0.09 - i * 0.0035, piece, 8, 1, true), i % 2 ? 0xfffaea : RED, { at: [0, low + (i + 0.5) * piece, 0] });
      }
      b.cylinder(0.1, 0.1, 0.1, GOLD, { at: [0, KITES.pole, 0] }, 8);
      around(6, (a, i) => {
        tuft(b, 0.13, i % 2 ? LEAF : LEAF_LIGHT, polar(a, 0.56, 0.05), [1.1, 0.9, 1]);
        flower(b, polar(a, 0.6, 0.18), 0.085, [YELLOW, WHITE, PINK][i % 3]!, [0.35, 0, 0]);
      });
      b.group({ at: [0.13, 0.95, 0.12], rot: [0, 0, 0.2] }, () => {
        b.cylinder(0.07, 0.07, 0.22, CREAM, {}, 8);
        for (const y of [-0.12, 0.12]) b.cylinder(0.12, 0.12, 0.03, WOOD, { at: [0, y, 0] }, 8);
      });
    },
    moving: [
      (b) => {
        const at = (p: Vec3): Vec3 => [p[0], p[1] - KITES.pole, p[2]];
        const string = (to: Vec3): void => tube(b, [[0, 0, 0], [to[0] * 0.55, to[1] * 0.42 - 0.08, to[2] * 0.5], to], [0.014, 0.014], WHITE, 4, 3);
        const flat = (color: number, points: readonly (readonly [number, number])[], z = 0): void => facets(b, color, [points.map(([x, y]) => [x, y, z] as Vec3)]);
        /** Rabiola em onda, com lacinhos. */
        const tail = (from: readonly [number, number], drift: number, length: number, colors: readonly number[]): void => {
          const point = (t: number): Vec3 => [from[0] + drift * t * 1.1 + Math.sin(t * 7) * 0.13, from[1] - length * t, Math.sin(t * 5) * 0.09 - 0.02];
          tube(b, [0, 0.2, 0.4, 0.6, 0.8, 1].map(point), [0.018, 0.014], CREAM, 10, 3);
          for (let i = 0; i < 5; i++) {
            const [x, y, z] = point(0.16 + i * 0.2);
            const color = colors[i % colors.length]!;
            for (const s of [-1, 1]) facets(b, color, [[[x, y, z], [x + s * 0.15, y - 0.075, z + 0.02], [x + s * 0.15, y + 0.075, z + 0.02]]]);
          }
        };
        const kite = (place: Vec3, lean: number, draw: () => void, hook = 0): void => {
          const p = at(place);
          string([p[0] + hook, p[1], p[2]]);
          b.group({ at: p, rot: [-0.42, -0.25, lean], scale: [1.18, 1.18, 1.18] }, draw);
        };
        // Losango em quatro cores.
        kite([-1.1, 3.72, 0.25], 0.24, () => {
          flat(RED, [[0, 0.08], [0, 0.68], [-0.5, 0.08]]);
          flat(YELLOW, [[0, 0.08], [0.5, 0.08], [0, 0.68]]);
          flat(TEAL, [[0, 0.08], [-0.5, 0.08], [0, -0.7]]);
          flat(0xfffaea, [[0, 0.08], [0, -0.7], [0.5, 0.08]]);
          b.box([0.035, 1.38, 0.03], WOOD_DARK, { at: [0, 0, -0.02] }, 0);
          b.box([1, 0.035, 0.03], WOOD_DARK, { at: [0, 0.08, -0.02] }, 0);
          tail([0, -0.7], -0.25, 0.75, [RED, YELLOW, TEAL]);
        });
        // Pipa de rua: seis lados, com faixas e o sol no meio.
        kite([1.14, 3.42, 0.3], -0.2, () => {
          flat(BLUE, [[-0.3, 0.5], [-0.46, 0.14], [0.46, 0.14], [0.3, 0.5]]);
          flat(WHITE, [[-0.46, 0.14], [-0.38, -0.18], [0.38, -0.18], [0.46, 0.14]]);
          flat(BLUE, [[-0.38, -0.18], [-0.24, -0.5], [0.24, -0.5], [0.38, -0.18]]);
          star(b, 0.24, YELLOW, GOLD, [0, 0.02, 0.02], 0.62, 0.15);
          for (const s of [-1, 1]) for (let i = 0; i < 3; i++) flat([PINK, YELLOW, PINK][i]!, [[s * (0.45 - i * 0.045), 0.08 - i * 0.16], [s * (0.6 - i * 0.045), 0.02 - i * 0.16], [s * (0.42 - i * 0.045), -0.04 - i * 0.16]], 0.01);
          tail([0, -0.5], 0.25, 0.72, [BLUE, WHITE, PINK]);
        });
        // Peixe de pano que o vento enche.
        kite([0.3, 4.35, -0.2], 0.12, () => {
          tube(b, [[-0.62, 0, 0], [-0.3, 0.03, 0], [0.05, 0, 0], [0.42, -0.06, 0], [0.62, -0.02, 0]], [0.2, 0.25, 0.24, 0.17, 0.07], ORANGE, 8, 9);
          b.add(new TorusGeometry(0.2, 0.03, 4, 10), CREAM, { at: [-0.62, 0, 0], rot: [0, Math.PI / 2, 0] });
          for (const [x, r] of [[-0.16, 0.262], [0.16, 0.236]] as const) tube(b, [[x, 0.01, 0], [x + 0.05, 0, 0], [x + 0.1, -0.012, 0]], [r, r - 0.012], CREAM, 2, 9);
          for (const s of [-1, 1]) flat(RED, [[0.6, 0], [1.02, s * 0.3], [0.82, 0]]);
          flat(RED, [[-0.25, 0.22], [0.2, 0.2], [0.12, 0.48]]);
          for (const s of [-1, 1]) {
            orb(b, 0.075, WHITE, { at: [-0.42, 0.07, s * 0.2] }, 7, 4);
            orb(b, 0.045, DARK, { at: [-0.44, 0.07, s * 0.25] }, 6, 4);
          }
        }, -0.7);
      },
      (part, time) => {
        part.position.y = KITES.pole;
        part.rotation.set(Math.sin(time * 1.2) * 0.03, Math.sin(time * 0.6) * 0.16, Math.sin(time * 0.9) * 0.05);
      },
    ],
  },
  flowerclock: {
    body(b) {
      const { tilt, center, radius } = CLOCK;
      // Mureta de pedra: acompanha a rampa do canteiro.
      const blocks = 24;
      for (const c of [0, 1]) {
        facets(b, c ? STONE_LIGHT : 0xb9b5aa, Array.from({ length: blocks / 2 }, (_, k) => {
          const [a0, a1] = [k * 2 + c, k * 2 + c + 1].map((i) => (i / blocks) * TAU) as [number, number];
          const [p, q] = [onSlope(dial(a0, radius + 0.09, 0.05)), onSlope(dial(a1, radius + 0.09, 0.05))];
          const foot = ([x, , z]: Vec3): Vec3 => [x * 1.02, -0.3, z * 1.02];
          return [foot(p), p, q, foot(q)];
        }));
      }
      b.group({ at: [0, center, 0], rot: [tilt, 0, 0] }, () => {
        b.add(new TorusGeometry(radius + 0.03, 0.085, 4, 24), CREAM, { at: [0, 0.05, 0], rot: [Math.PI / 2, 0, 0] });
        b.cylinder(radius, radius, 0.08, SOIL, { at: [0, 0.03, 0] }, 24);
        // Folhagem no meio, em fatias de dois verdes, e o anel de flores.
        around(12, (a, i) => b.add(new CylinderGeometry(0.93, 0.93, 0.05, 2, 1, false, a, TAU / 12), i % 2 ? 0x9ad465 : 0x83c557, { at: [0, 0.075, 0] }));
        const colors = [PINK, 0xffb7c5, WHITE, PINK, 0xffb7c5, WHITE, YELLOW];
        around(28, (a, i) => orb(b, 0.142, colors[i % 7]!, { at: dial(a, 1.12, 0.09), rot: [0, -a, 0], scale: [1, 0.75, 1] }, 6, 3));
        // As horas: girassol nos quartos, florzinha vermelha nas outras.
        around(12, (a, i) => {
          if (i % 3) return void flower(b, dial(a, 0.84, 0.14), 0.085, RED, [0, 0, 0]);
          b.group({ at: dial(a, 0.82, 0.13) }, () => {
            around(8, (t) => orb(b, 0.075, YELLOW, { at: [Math.cos(t) * 0.1, 0.02, Math.sin(t) * 0.1], rot: [0, -t, 0], scale: [1.25, 0.4, 0.75] }, 5, 2));
            orb(b, 0.075, WOOD_DARK, { at: [0, 0.035, 0], scale: [1, 0.6, 1] }, 6, 3);
          });
        });
        // Ponteiro das horas, parado perto das dez.
        b.group({ at: [0, 0.18, 0], rot: [0, 1.1, 0] }, () => {
          b.box([0.11, 0.05, 0.46], WHITE, { at: [0, 0, -0.2] }, 0.02);
          facets(b, WHITE, [[[0, 0.035, -0.62], [-0.17, 0.03, -0.36], [0.17, 0.03, -0.36]]]);
          facets(b, 0xd9d2c4, [[[0, 0.035, -0.62], [-0.17, 0.03, -0.36], [0, -0.03, -0.36]], [[0, 0.035, -0.62], [0, -0.03, -0.36], [0.17, 0.03, -0.36]]]);
        });
      });
      // Trepadeira florida descendo pelas costas da mureta.
      for (const [a, y, k] of [[2.62, 1.12, 1], [2.72, 0.86, 0.8], [3.34, 1.16, 0.9], [3.42, 0.9, 1], [3.38, 0.62, 0.75]] as const) tuft(b, 0.2 * k, k < 0.9 ? PINK : LEAF, polar(a, 1.3, y), [1.15, 1, 0.8]);
      // Moitas no pé da mureta.
      for (const [a, k] of [[-0.95, 1], [-0.62, 0.8], [0.66, 0.85], [1, 1], [2.5, 0.9], [-2.4, 1]] as const) {
        tuft(b, 0.2 * k, k > 0.9 ? LEAF : LEAF_LIGHT, polar(a, 1.33, 0.06), [1.1, 0.8, 1]);
        flower(b, polar(a, 1.4, 0.22), 0.09, k > 0.9 ? WHITE : YELLOW, [0.5, 0, 0]);
      }
    },
    moving: [
      (b) => {
        b.box([0.09, 0.05, 0.76], WHITE, { at: [0, 0, -0.32] }, 0.02);
        facets(b, WHITE, [[[0, 0.03, -0.92], [-0.14, 0.025, -0.66], [0.14, 0.025, -0.66]]]);
        facets(b, 0xd9d2c4, [[[0, 0.03, -0.92], [-0.14, 0.025, -0.66], [0, -0.03, -0.66]], [[0, 0.03, -0.92], [0, -0.03, -0.66], [0.14, 0.025, -0.66]]]);
        b.cylinder(0.1, 0.12, 0.08, GOLD_DARK, { at: [0, 0, 0] }, 10);
        orb(b, 0.08, GOLD, { at: [0, 0.05, 0] }, 8, 5);
        // Uma borboleta pega carona no ponteiro.
        b.group({ at: [0, 0.07, -0.44], rot: [0, 0.5, 0], scale: [1.5, 1.5, 1.5] }, () => {
          orb(b, 0.03, DARK, { scale: [0.8, 0.8, 3.2], at: [0, 0.02, 0] }, 5, 3);
          for (const s of [-1, 1]) {
            facets(b, ORANGE, [[[0, 0.02, 0.01], [s * 0.18, 0.15, -0.17], [s * 0.21, 0.16, -0.01], [s * 0.1, 0.09, 0.04]]]);
            facets(b, YELLOW, [[[0, 0.02, 0.01], [s * 0.1, 0.09, 0.04], [s * 0.14, 0.11, 0.13], [s * 0.04, 0.05, 0.12]]]);
          }
        });
      },
      (part, time) => {
        const { tilt, center } = CLOCK;
        const lift = 0.25;
        part.position.set(0, center + lift * Math.cos(tilt), lift * Math.sin(tilt));
        part.rotation.set(tilt, -time * 0.08 - 0.9, 0);
      },
    ],
  },
  trophy: {
    body(b) {
      const turn = Math.PI / 8;
      // Pedestal de madeira, com placa dourada e louros.
      b.cylinder(0.96, 1.02, 0.5, STONE_LIGHT, { at: [0, -0.13, 0], rot: [0, turn, 0] }, 8);
      b.cylinder(0.76, 0.84, 0.14, WOOD_DARK, { at: [0, 0.18, 0], rot: [0, turn, 0] }, 8);
      b.cylinder(0.66, 0.72, 0.56, WOOD, { at: [0, 0.5, 0], rot: [0, turn, 0] }, 8);
      b.cylinder(0.78, 0.72, 0.12, WOOD_DARK, { at: [0, 0.82, 0], rot: [0, turn, 0] }, 8);
      b.cylinder(0.7, 0.7, 0.04, WOOD_LIGHT, { at: [0, 0.89, 0], rot: [0, turn, 0] }, 8);
      around(8, (a, i) => b.group({ rot: [0, a, 0] }, () => {
        b.box([0.4, 0.38, 0.04], i ? WOOD_LIGHT : GOLD, { at: [0, 0.5, 0.635], rot: [-0.1, 0, 0] }, 0);
      }));
      star(b, 0.13, WHITE, CREAM, [0, 0.5, 0.67], 0.5, 0.25);
      // A taça.
      lathe(b, GOLD_DARK, [[0.36, 0.9], [0.36, 0.98], [0.3, 1.02]], 14);
      lathe(b, GOLD, [[0.3, 1.01], [0.13, 1.08], [0.085, 1.32]], 14);
      orb(b, 0.15, GOLD_LIGHT, { at: [0, 1.36, 0], scale: [1, 0.72, 1] }, 10, 6);
      b.group({ at: [0, TROPHY_LIFT, 0] }, () => {
      lathe(b, GOLD_DARK, [[0.085, 1.3], [0.15, 1.46], [0.36, 1.59]], 14);
      lathe(b, GOLD, [[0.36, 1.55], [0.54, 1.74], [0.63, 2], [0.65, 2.26]], 18);
      lathe(b, GOLD_LIGHT, [[0.65, 2.24], [0.72, 2.3], [0.72, 2.36], [0.63, 2.37], [0.6, 2.28]], 18);
      star(b, 0.24, GOLD_LIGHT, 0xfff3c4, [0, 1.98, 0.63], 0.48, 0.35);
      for (const s of [-1, 1]) {
        tube(b, [[s * 0.6, 2.2, 0], [s * 0.88, 2.24, 0], [s * 0.95, 1.95, 0], [s * 0.72, 1.7, 0], [s * 0.46, 1.66, 0]], [0.05, 0.06, 0.065, 0.055, 0.045], GOLD_DARK, 9, 6);
        // Laço e pontas da fita em cada alça.
        const [near, far] = s < 0 ? [RED, 0xb94a3b] : [BLUE, 0x34639c];
        b.group({ at: [s * 0.86, 2.24, 0.07], rot: [0, 0, -s * 0.2] }, () => {
          for (const k of [-1, 1]) orb(b, 0.12, near, { at: [k * 0.11, 0.03, 0], rot: [0, 0, k * 0.45], scale: [1.1, 0.6, 0.55] }, 7, 4);
          orb(b, 0.06, far, { at: [0, 0.01, 0.04] }, 6, 4);
        });
        ribbon(b, [[s * 0.84, 2.2, 0.09], [s * 0.8, 1.95, 0.17], [s * 0.88, 1.7, 0.13], [s * 0.82, 1.42, 0.2]], [0.055, 0, 0], near);
        ribbon(b, [[s * 0.89, 2.2, 0.07], [s * 0.95, 1.98, 0.13], [s * 0.93, 1.76, 0.08], [s * 0.97, 1.56, 0.14]], [0.05, 0.01, 0], far);
      }
      });
      // Coroa de louros no pé da taça.
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.add(leaf(0.3, 0.15, 0.06, 0, 2), i % 2 ? LEAF : LEAF_LIGHT, { at: polar(s * (0.25 + i * 0.36), 0.52, 0.93), rot: [0, s > 0 ? -0.5 + i * 0.36 : Math.PI + 0.5 - i * 0.36, 0.3] });
      orb(b, 0.07, RED, { at: polar(0, 0.55, 0.97) }, 6, 4);
    },
    moving: [
      (b) => {
        // Um mar pequenininho dentro da taça, com o veleiro em cima.
        b.cylinder(0.615, 0.615, 0.04, WATER, { at: [0, 0, 0] }, 18);
        around(7, (a) => orb(b, 0.1, FOAM, { at: polar(a, 0.47, 0.02), rot: [0, a, 0], scale: [1.6, 0.45, 0.6] }, 6, 3), 0.3);
        b.group({ at: [0, 0.22, 0], rot: [0, Math.PI / 2, 0], scale: [1.14, 1.14, 1.14] }, () => {
          b.add(hullBand(HULL, 0, 0.68, 8, 2), RED);
          b.add(hullBand(HULL, 0.68, 1, 8, 1), 0xfffaea);
          orb(b, 0.2, WOOD_LIGHT, { at: [0, -0.03, -0.04], scale: [0.85, 0.2, 2] }, 8, 3);
        });
        b.cylinder(0.018, 0.026, 1.24, WOOD_DARK, { at: [0.02, 0.78, 0] }, 6);
        // Duas velas com barriga.
        const sail = (color: number, x: number, reach: number, low: number, high: number): void => {
          const n = 5;
          const p = (t: number, s: number): Vec3 => [x + s * reach * (1 - t) ** 0.85, low + (high - low) * t, Math.sin(s * Math.PI * 0.75) * 0.13 * (1 - t * 0.7)];
          facets(b, color, Array.from({ length: n * 3 }, (_, i) => {
            const [t0, t1, s0, s1] = [Math.floor(i / 3) / n, (Math.floor(i / 3) + 1) / n, (i % 3) / 3, ((i % 3) + 1) / 3];
            return [p(t0, s0), p(t0, s1), p(t1, s1), p(t1, s0)];
          }));
        };
        sail(0xfffaea, -0.03, -0.52, 0.36, 1.34);
        sail(0xf5a3a0, 0.08, 0.42, 0.34, 1.14);
        ribbon(b, [[0.02, 1.36, 0], [-0.13, 1.39, 0.03], [-0.27, 1.34, 0]], [0, 0.045, 0], TEAL);
        orb(b, 0.045, GOLD, { at: [0.02, 1.42, 0] }, 6, 4);
      },
      (part, time) => {
        part.position.y = 2.29 + TROPHY_LIFT;
        part.rotation.set(0, -0.4 + Math.sin(time * 0.5) * 0.3, Math.sin(time * 1.5) * 0.035);
      },
    ],
  },
  seatree: {
    body(b) {
      // Montinho de areia no lugar da neve.
      orb(b, 1, PALETTE.sand, { scale: [1.12, 0.16, 1.12] }, 14, 5);
      b.cylinder(0.12, 0.17, 1, DRIFTWOOD, { at: [0, 0.45, 0] }, 7);
      const { tiers, base, step, wide, shrink } = PINE_TREE;
      for (let k = 0; k < tiers; k++) {
        const [y, r] = [base + k * step, wide - k * shrink];
        b.cone(r * 0.8, step * 1.75, k % 2 ? PINE : 0x357a50, { at: [0, y + step * 0.75, 0] }, 9);
        const count = [13, 11, 10, 8, 6][k]!;
        around(count, (a, i) => b.add(leaf(r, r * 0.5 + 0.1, 0.1, r * 0.34, k > 2 ? 2 : 3), i % 2 ? PINE : LEAF, { at: [0, y + step * 0.62, 0], rot: [0, a, 0] }), k * 0.5);
        // Galhos lavados pelo mar aparecem entre as folhas.
        if (k < 4) around(4, (a) => b.cylinder(0.024, 0.05, r * 0.7, DRIFTWOOD, { at: polar(a, r * 0.72, y + step * 0.58), rot: [Math.PI / 2 - 0.22, a, 0] }, 4), k * 0.9 + 0.35);
      }
      // Corda e luzinhas dão a volta na árvore.
      const spot = (t: number, out: number): Vec3 => {
        const y = 0.72 + t * 1.95;
        return polar(t * TAU * 3.4 + 0.4, 0.85 * (1 - t) + 0.13 + out, y);
      };
      tube(b, Array.from({ length: 28 }, (_, i) => spot(i / 27, -0.03)), [0.024, 0.02], ROPE, 32, 3);
      for (let i = 0; i < 18; i++) orb(b, 0.056, [0xffe27a, 0xffb0a0, 0xfff6cf][i % 3]!, { at: spot((i + 0.5) / 18.5, 0.02) }, 4, 2);
      // Boias e conchas penduradas.
      const place = (a: number, y: number): Vec3 => polar(a, Math.max(0.24, 1.1 - (y - 0.72) * 0.47), y);
      for (const [a, y, color] of [[-0.55, 0.92, RED], [0.75, 0.98, YELLOW], [2.5, 1.05, RED], [4.1, 1, TEAL], [0.12, 1.32, TEAL], [-1.1, 1.5, YELLOW], [1.55, 1.58, RED], [0.55, 1.86, RED], [-0.5, 2.12, TEAL]] as const) {
        b.group({ at: place(a, y), scale: [1, 1.1, 1] }, () => {
          orb(b, 0.115, color, {}, 6, 4);
          b.add(new CylinderGeometry(0.119, 0.119, 0.05, 6, 1, true), WHITE);
        });
      }
      for (const [a, y] of [[0.2, 0.86], [-0.95, 1.12], [1.3, 1.24], [-0.32, 1.6], [2, 1.4], [3.6, 1.35], [0.02, 2.1]] as const) shell(b, place(a, y), a, 0.13, a > 0.9 ? [CREAM, 0xffd9a8] : [PINK, 0xffd0d8]);
      gift(b, [-0.62, 0.72], [0.36, 0.3, 0.34], 0.35, RED, CREAM);
      gift(b, [0.66, 0.66], [0.42, 0.24, 0.36], -0.4, TEAL, YELLOW);
      gift(b, [0.1, 0.92], [0.25, 0.22, 0.25], 0.15, YELLOW, RED);
      gift(b, [-0.3, -0.88], [0.34, 0.28, 0.3], 0.5, BLUE, WHITE);
    },
    moving: [
      (b) => {
        // Estrela do mar, com as pintinhas claras.
        star(b, 0.36, 0xffa04d, ORANGE, [0, 0, 0], 0.46, 0.3);
        for (let i = 0; i < 5; i++) for (const r of [0.12, 0.21]) {
          const a = (i / 5) * TAU;
          orb(b, 0.027, CREAM, { at: [Math.sin(a) * r, Math.cos(a) * r, 0.1 - r * 0.25] }, 4, 2);
        }
      },
      (part, time) => {
        part.position.y = 2.98;
        part.rotation.set(-0.12, Math.sin(time * 0.9) * 0.25, Math.sin(time * 1.3) * 0.08);
      },
    ],
  },
};
