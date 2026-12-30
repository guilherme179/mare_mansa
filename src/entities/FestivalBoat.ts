import { BoxGeometry, CircleGeometry, CatmullRomCurve3, Group, MathUtils, Mesh, MeshBasicMaterial, TorusGeometry, Vector3, type Object3D } from 'three';
import { PALETTE } from '../config/palette';
import { LAYOUT } from '../config/world';
import type { FestivalId } from '../data/festivals';
import { ShapeBuilder, type Vec3 } from '../render/ShapeBuilder';
import { float, hullMaterial } from './Boat';
import { GOLD, facets } from './buildingParts';
import { leaf } from './cropModels';
import { TAU, around, flower, gores, lathe, orb, tube, tuft } from './decorationParts';
import type { Entity } from './Entity';
import { gunwale, hullBand, hullPoint, type HullShape } from './hull';

export interface FestivalBoatEntity extends Entity {
  /** Atraca com a festa dada, ou parte se for null. `instant` pula a viagem. */
  setFestival(id: FestivalId | null, instant?: boolean): void;
  /** Volume para toque, só enquanto está atracado. */
  readonly pickables: Object3D[];
}

const HULL: HullShape = { length: 5.2, beam: 2.6, depth: 1.05, sheer: 0.5 };
const AFLOAT = 0.56;
const DECK = -0.14;
const CABIN = { z: -1.2, radius: 0.8, top: 1.05 };
/** Pontas do varal: o mastro da proa e o que sai do telhado. */
const FORE: Vec3 = [0, 3.05, 1.62];
const AFT: Vec3 = [0, 2.95, CABIN.z];

const DARK = 0x2d2019;
const LAMP = 0xffd877;
const ORANGE = 0xff9a35;
const PURPLE = 0x8a63c9;
const {
  red: RED, cream: CREAM, white: WHITE, teal: TEAL, blue: BLUE, yellow: YELLOW, pink: PINK, iron: IRON, rope: ROPE, pine: PINE,
  wood: WOOD, woodLight: WOOD_LIGHT, woodDark: WOOD_DARK, leaf: LEAF, leafLight: LEAF_LIGHT,
} = PALETTE;

type Draw = (b: ShapeBuilder) => void;

/** Meia largura do casco na altura do convés: a proa sobe e se estreita. */
function deckHalf(t: number): number {
  let r = 1;
  while (r > 0.05 && hullPoint(HULL, t, r, 1)[1] > DECK) r -= 0.02;
  return hullPoint(HULL, t, r, 1)[0];
}

interface Theme {
  hull: number;
  band: number;
  trim: number;
  roof: readonly [number, number];
  flags: readonly number[];
  /** Bandeirinha com o corte em V das festas de junho. */
  notched?: boolean;
  /** Cores das lanterninhas que descem para a proa e a popa. */
  lamps?: readonly number[];
  /** Peça do convés, de frente para a câmera; o pé fica em y = 0. */
  piece: Draw;
  /** O que mais se pendura no barco, no lugar dele. */
  extra?: Draw;
  /** O que balança junto com o varal, contado do meio dele. */
  airy?: Draw;
}

const lerp = (a: Vec3, c: Vec3, t: number, sag: number): Vec3 => [0, a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (c[2] - a[2]) * t];

/** Linha que pende entre dois pontos, no plano que corta o barco ao meio. */
function line(b: ShapeBuilder, from: Vec3, to: Vec3, sag: number, parts: number): void {
  for (let i = 0; i < parts; i++) {
    const [p, q] = [lerp(from, to, i / parts, sag), lerp(from, to, (i + 1) / parts, sag)];
    const [dy, dz] = [q[1] - p[1], q[2] - p[2]];
    b.box([0.03, 0.03, Math.hypot(dy, dz) + 0.01], CREAM, { at: [0, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], rot: [Math.atan2(-dy, dz), 0, 0] }, 0);
  }
}

function lampion(b: ShapeBuilder, [x, y, z]: Vec3, radius: number, color: number): void {
  orb(b, radius, color, { at: [x, y - radius, z], scale: [1, 0.92, 1] }, 7, 4);
  for (const dy of [0, -radius * 1.92]) b.box([radius * 0.75, radius * 0.24, radius * 0.75], IRON, { at: [x, y + dy, z] }, 0);
  b.cone(radius * 0.22, radius * 0.7, GOLD, { at: [x, y - radius * 2.3, z], rot: [Math.PI, 0, 0] }, 4);
}

/** Estrela cheia, de frente para +z. */
function star(b: ShapeBuilder, radius: number, color: number, at: Vec3): void {
  const tip = (i: number): Vec3 => {
    const [a, r] = [Math.PI / 2 + (i / 10) * TAU, i % 2 ? radius * 0.5 : radius];
    return [Math.cos(a) * r, Math.sin(a) * r, 0];
  };
  for (const s of [-1, 1]) facets(b, color, Array.from({ length: 10 }, (_, i) => [[0, 0, s * radius * 0.25], tip(i), tip(i + 1)]), { at });
}

function kite(b: ShapeBuilder, at: Vec3, size: number, [a, c]: readonly [number, number], lean: number): void {
  b.group({ at, rot: [0, 0, lean], scale: [size, size, size] }, () => {
    const [top, right, low, left]: Vec3[] = [[0, 0.6, 0], [0.45, 0.12, 0], [0, -0.7, 0], [-0.45, 0.12, 0]];
    const middle: Vec3 = [0, 0.12, 0.08];
    facets(b, a, [[middle, top!, left!], [middle, low!, right!]]);
    facets(b, c, [[middle, right!, top!], [middle, left!, low!]]);
    for (let i = 0; i < 3; i++) {
      const [x, y] = [Math.sin(i * 1.9 + 0.6) * 0.1, -0.86 - i * 0.24];
      for (const s of [-1, 1]) facets(b, i % 2 ? a : c, [[[x, y, 0], [x + s * 0.15, y + 0.08, 0], [x + s * 0.15, y - 0.08, 0]]]);
    }
  });
}

/** Vela estufada no eixo do barco, em faixas; `z` é o mastro e `reach` vai para a popa (ou para a proa, se negativo). */
function sail(b: ShapeBuilder, z: number, reach: number, low: number, height: number, colors: readonly number[]): void {
  const rows = 7;
  const point = (k: number, t: number): Vec3 => {
    const width = reach * (1 - k / rows);
    return [Math.sin(t * Math.PI) * 0.24 * (1 - k / rows) + 0.02, low + (k / rows) * height, z - width * t];
  };
  for (let k = 0; k < rows; k++) {
    facets(b, colors[k % colors.length]!, [0, 1, 2, 3].map((i) => [point(k, i / 4), point(k + 1, i / 4), point(k + 1, (i + 1) / 4), point(k, (i + 1) / 4)]));
  }
}

/** Espiga em pé, com a palha aberta. */
function corn(b: ShapeBuilder, x: number, z: number, height: number, lean: number): void {
  b.group({ at: [x, 0, z], rot: [0, 0, lean] }, () => {
    const rows = 7;
    for (let i = 0; i < rows; i++) {
      const [t0, t1] = [i / rows, (i + 1) / rows];
      const r = (t: number): number => 0.25 * Math.sqrt(Math.max(0.03, 1 - t ** 3));
      b.cylinder(r(t1), r(t0), height / rows + 0.01, i % 2 ? YELLOW : 0xffd766, { at: [0, 0.2 + (i + 0.5) * (height / rows), 0], rot: [0, i * 0.4, 0] }, 9);
    }
    around(5, (a, i) => b.add(leaf(height * 0.85, 0.4, 0.05, 0.12, 4), i % 2 ? LEAF : LEAF_LIGHT, { at: [Math.cos(a) * 0.16, 0.12, -Math.sin(a) * 0.16], rot: [0, a, 1.12] }), 0.3);
  });
}

function gift(b: ShapeBuilder, at: Vec3, size: number, color: number, ribbon: number): void {
  b.group({ at, rot: [0, at[0], 0] }, () => {
    b.box([size, size * 0.85, size], color, { at: [0, size * 0.42, 0] }, 0);
    b.box([size * 0.22, size * 0.88, size * 1.03], ribbon, { at: [0, size * 0.43, 0] }, 0);
    b.box([size * 1.03, size * 0.88, size * 0.22], ribbon, { at: [0, size * 0.43, 0] }, 0);
    for (const s of [-1, 1]) orb(b, size * 0.17, ribbon, { at: [s * size * 0.17, size * 0.95, 0], scale: [1.2, 0.7, 0.7] }, 5, 3);
  });
}

/** Flores pela borda do barco. */
const trimFlowers = (colors: readonly number[]): Draw => (b) => {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const g = gunwale(HULL, 0.12 + i * 0.145);
      tuft(b, 0.13, i % 2 ? LEAF : LEAF_LIGHT, [side * g.x, g.y + 0.07, g.z - 0.13]);
      flower(b, [side * (g.x + 0.03), g.y + 0.13, g.z], 0.15, colors[i % colors.length]!, [0, 0, -side * 0.7]);
    }
  }
};

const THEMES: Record<FestivalId, Theme> = {
  virada: {
    hull: 0x5fb2dc, band: WHITE, trim: GOLD, roof: [WHITE, 0x9fd4ec], flags: [WHITE, 0x9fd4ec, GOLD],
    extra: trimFlowers([WHITE]),
    piece(b) {
      // Cesto de flores brancas para entregar ao mar.
      for (let i = 0; i < 3; i++) b.cylinder(0.56 + i * 0.05, 0.52 + i * 0.05, 0.13, i % 2 ? WOOD : 0xe3b67e, { at: [0, 0.07 + i * 0.13, 0] }, 14);
      b.add(new TorusGeometry(0.67, 0.05, 4, 14), 0x5fb2dc, { at: [0, 0.4, 0], rot: [Math.PI / 2, 0, 0] });
      orb(b, 0.6, LEAF, { at: [0, 0.4, 0], scale: [1, 0.85, 1] }, 9, 6);
      const spot = (count: number, r: number, y: number, tilt: number, size: number, turn: number): void =>
        around(count, (a, i) => b.group({ at: [Math.cos(a) * r, y, Math.sin(a) * r], rot: [0, -a, 0] }, () => flower(b, [0, 0, 0], size, i % 4 === 3 ? 0xfff0c2 : WHITE, [0, 0, -tilt])), turn);
      spot(8, 0.58, 0.52, 0.95, 0.21, 0.2);
      spot(6, 0.36, 0.8, 0.55, 0.22, 0.5);
      flower(b, [0, 0.98, 0.02], 0.28, WHITE, [0.35, 0, 0]);
    },
  },
  carnaval: {
    hull: PURPLE, band: YELLOW, trim: 0xe85f94, roof: [0xe85f94, YELLOW], flags: [YELLOW, 0x54c08a, 0xe85f94, 0x4fb3e8, PURPLE], lamps: [YELLOW, 0x54c08a, 0xe85f94],
    piece(b) {
      // Máscara gigante com plumas.
      b.cylinder(0.05, 0.07, 0.9, GOLD, { at: [0, 0.4, -0.05] }, 7);
      b.cylinder(0.34, 0.4, 0.12, PURPLE, { at: [0, 0.06, -0.05] }, 12);
      for (let i = -4; i <= 4; i++) {
        const color = [0x54c08a, 0xe85f94, 0x4fb3e8, YELLOW][(i + 4) % 4]!;
        const long = 1.15 - Math.abs(i) * 0.07;
        b.group({ at: [i * 0.07, 1.05, -0.1 - Math.abs(i) * 0.012], rot: [-0.12, 0, -i * 0.27] }, () => {
          const [low, wide, high]: number[] = [0, long * 0.72, long];
          for (const s of [-1, 1]) facets(b, color, [[[0, low!, 0.05], [s * 0.1, long * 0.3, 0], [s * 0.19, wide!, 0], [0, high!, 0.05]]]);
          orb(b, 0.09, GOLD, { at: [0, long * 0.8, 0.04], scale: [1, 1.3, 0.5] }, 6, 4);
        });
      }
      for (const s of [-1, 1]) {
        orb(b, 0.36, GOLD, { at: [s * 0.29, 0.98, 0], rot: [0, 0, s * 0.35], scale: [1.15, 0.8, 0.35] }, 10, 6);
        orb(b, 0.17, DARK, { at: [s * 0.29, 0.98, 0.1], rot: [0, 0, s * 0.35], scale: [1.2, 0.7, 0.3] }, 8, 4);
        b.cone(0.13, 0.34, GOLD, { at: [s * 0.68, 1.18, 0], rot: [0, 0, -s * 0.9], scale: [1, 1, 0.5] }, 5);
        orb(b, 0.06, 0xe85f94, { at: [s * 0.5, 0.78, 0.1] }, 5, 3);
      }
      b.cone(0.1, 0.26, GOLD, { at: [0, 0.86, 0.13], rot: [Math.PI, 0, 0] }, 5);
      orb(b, 0.09, 0xe85f94, { at: [0, 1.2, 0.1] }, 6, 4);
      // Tambor do bloco.
      b.group({ at: [0.72, 0.24, -0.34], rot: [0.3, 0, -0.2] }, () => {
        b.cylinder(0.26, 0.26, 0.36, TEAL, {}, 12);
        for (const s of [-1, 1]) b.cylinder(0.28, 0.28, 0.06, s > 0 ? CREAM : YELLOW, { at: [0, s * 0.18, 0] }, 12);
      });
    },
    extra(b) {
      const colors = [YELLOW, 0x54c08a, 0xe85f94, 0x4fb3e8, WHITE];
      // Confete no convés e serpentina na borda.
      for (let i = 0; i < 46; i++) {
        const [t, across] = [0.12 + ((i * 0.618) % 1) * 0.76, ((i * 0.381) % 1) * 1.7 - 0.85];
        b.add(new CircleGeometry(0.075, 4), colors[i % 5]!, { at: [deckHalf(t) * across, DECK + 0.05, (t - 0.5) * HULL.length], rot: [-Math.PI / 2, 0, i] });
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 7; i++) {
          const [p, q] = [gunwale(HULL, 0.08 + i * 0.12), gunwale(HULL, 0.2 + i * 0.12)];
          tube(b, [[side * p.x, p.y + 0.06, p.z], [side * ((p.x + q.x) / 2 + 0.08), (p.y + q.y) / 2 - 0.2, (p.z + q.z) / 2], [side * q.x, q.y + 0.06, q.z]], [0.035, 0.05, 0.035], colors[i % 4]!, 4, 3);
        }
      }
    },
  },
  lanternas: {
    hull: 0x3a4a8c, band: 0xffc46b, trim: RED, roof: [RED, 0xffb347], flags: [0xffb347, RED], lamps: [0xff8a4a, LAMP, RED],
    piece(b) {
      // Lanternas de papel num arco de bambu; a do meio é quase uma lua.
      const bamboo = 0xa9b856;
      for (const s of [-1, 1]) {
        b.cylinder(0.05, 0.06, 1.95, bamboo, { at: [s * 0.86, 0.95, -0.1] }, 6);
        for (const y of [0.5, 1.1, 1.7]) b.cylinder(0.07, 0.07, 0.04, 0x7f9140, { at: [s * 0.86, y, -0.1] }, 6);
        lampion(b, [s * 0.63, 1.82, 0], 0.2, 0xffd87a);
      }
      b.cylinder(0.05, 0.05, 2.1, bamboo, { at: [0, 1.9, -0.1], rot: [0, 0, Math.PI / 2] }, 6);
      around(10, (a, i) => b.group({ rot: [0, a, 0] }, () => {
        const ring = [[0.16, 1.62], [0.42, 1.42], [0.54, 1.12], [0.42, 0.8], [0.16, 0.6]] as const;
        const w = TAU / 20;
        facets(b, i % 2 ? 0xff7043 : 0xffa35c, ring.slice(1).map(([r1, y1], k) => {
          const [r0, y0] = ring[k]!;
          return [[-Math.sin(w) * r0, y0, Math.cos(w) * r0], [-Math.sin(w) * r1, y1, Math.cos(w) * r1], [Math.sin(w) * r1, y1, Math.cos(w) * r1], [Math.sin(w) * r0, y0, Math.cos(w) * r0]];
        }));
      }));
      for (const y of [1.65, 0.57]) b.cylinder(0.18, 0.18, 0.09, DARK, { at: [0, y, 0] }, 8);
      b.cylinder(0.02, 0.02, 0.24, ROPE, { at: [0, 1.78, 0] }, 4);
      b.cone(0.08, 0.34, GOLD, { at: [0, 0.36, 0], rot: [Math.PI, 0, 0] }, 5);
      for (const s of [-1, 1]) {
        b.box([0.24, 0.3, 0.24], 0xfff0c2, { at: [s * 0.42, 0.18, 0.34], rot: [0, 0.4, 0] }, 0);
        for (const y of [0.02, 0.35]) b.box([0.3, 0.05, 0.3], WOOD_DARK, { at: [s * 0.42, y, 0.34], rot: [0, 0.4, 0] }, 0);
      }
    },
  },
  fartura: {
    hull: 0xd87840, band: CREAM, trim: LEAF, roof: [LEAF, CREAM], flags: [ORANGE, LEAF, YELLOW, RED],
    piece(b) {
      // Caldeirão no fogo, com a colher de pau dentro.
      b.cylinder(0.62, 0.66, 0.1, PALETTE.stone, { at: [0, 0.05, 0] }, 12);
      around(7, (a, i) => b.cone(0.11, 0.3, i % 2 ? ORANGE : 0xf2602a, { at: [Math.cos(a) * 0.4, 0.22, Math.sin(a) * 0.4] }, 5));
      lathe(b, 0x3f454c, [[0.2, 0.2], [0.5, 0.3], [0.66, 0.58], [0.62, 0.86], [0.55, 0.96]], 14);
      b.add(new TorusGeometry(0.58, 0.07, 5, 14), 0x5a626b, { at: [0, 0.97, 0], rot: [Math.PI / 2, 0, 0] });
      b.cylinder(0.55, 0.55, 0.03, ORANGE, { at: [0, 0.93, 0] }, 14);
      for (const s of [-1, 1]) b.add(new TorusGeometry(0.12, 0.035, 4, 8), 0x5a626b, { at: [s * 0.68, 0.78, 0] });
      ([[0.2, 0.18, RED], [-0.24, 0.2, YELLOW], [-0.1, -0.16, LEAF_LIGHT], [0.05, 0.36, LEAF], [-0.36, -0.06, RED], [0.3, -0.14, YELLOW]] as const).forEach(([x, z, color]) => orb(b, 0.12, color, { at: [x, 0.96, z] }, 6, 4));
      b.cylinder(0.035, 0.045, 1.15, WOOD_LIGHT, { at: [0.32, 1.35, -0.1], rot: [0, 0, -0.4] }, 6);
      for (let i = 0; i < 3; i++) orb(b, 0.15 - i * 0.03, WHITE, { at: [-0.2 + (i % 2) * 0.14, 1.28 + i * 0.24, 0] }, 7, 5);
    },
    extra(b) {
      // Caixote da colheita na proa.
      b.box([0.66, 0.42, 0.4], WOOD_LIGHT, { at: [0, 0.18, 1.98] }, 0);
      for (let i = 0; i < 6; i++) orb(b, 0.12, i % 3 ? RED : LEAF_LIGHT, { at: [(i % 3) * 0.2 - 0.2, 0.43, 1.88 + Math.floor(i / 3) * 0.2] }, 6, 4);
    },
  },
  junina: {
    hull: RED, band: YELLOW, trim: BLUE, roof: [BLUE, YELLOW], flags: [YELLOW, BLUE, WHITE, 0x54c08a, 0xe85f94], notched: true, lamps: [YELLOW, RED, BLUE],
    piece(b) {
      // Milho verde saindo do fardo de palha.
      b.box([1.4, 0.42, 0.72], 0xe8bd5a, { at: [0, 0.21, -0.02] }, 0.08);
      for (const x of [-0.4, 0.4]) b.box([0.07, 0.44, 0.75], RED, { at: [x, 0.22, -0.02] }, 0);
      corn(b, 0, -0.02, 1.2, 0);
      corn(b, -0.42, 0.06, 0.92, 0.28);
      corn(b, 0.42, 0.06, 0.92, -0.28);
      // A do meio foi de chapéu de palha.
      b.group({ at: [0.02, 1.36, 0], rot: [0.12, 0, -0.14] }, () => {
        b.cylinder(0.34, 0.36, 0.05, 0xf0cc7a, {}, 12);
        b.cylinder(0.15, 0.19, 0.2, 0xf0cc7a, { at: [0, 0.12, 0] }, 9);
        b.cylinder(0.195, 0.195, 0.06, RED, { at: [0, 0.06, 0] }, 9);
      });
    },
    airy(b) {
      // Balãozinho de papel, só de enfeite.
      const spots = [[0, 0.62], [0.27, 0.4], [0.27, 0.18], [0.09, 0]] as const;
      b.group({ at: [0.2, -1.12, 0.5], scale: [1.15, 1.15, 1.15] }, () => {
        gores(b, spots, 8, [0xe85f94, YELLOW, BLUE, WHITE]);
        b.box([0.02, 0.3, 0.02], CREAM, { at: [-0.06, 0.74, 0], rot: [0, 0, 0.4] }, 0);
      });
    },
  },
  ventos: {
    hull: 0x57b7c9, band: WHITE, trim: ORANGE, roof: [WHITE, ORANGE], flags: [ORANGE, YELLOW, 0x4fb3e8, WHITE],
    piece(b) {
      // Pipa grande no cavalete e um cata-vento.
      for (const s of [-1, 1]) b.cylinder(0.035, 0.035, 1.3, WOOD_DARK, { at: [s * 0.24 - 0.2, 0.6, -0.12], rot: [0, 0, s * 0.3] }, 5);
      kite(b, [-0.2, 1.22, 0], 1.25, [RED, YELLOW], 0.18);
      b.cylinder(0.03, 0.035, 1.2, WHITE, { at: [0.72, 0.6, 0.2] }, 6);
      around(6, (a, i) => facets(b, [RED, WHITE, 0x4fb3e8][i % 3]!, [[[0.72, 1.2, 0.26], [0.72 + Math.cos(a) * 0.4, 1.2 + Math.sin(a) * 0.4, 0.26], [0.72 + Math.cos(a + 0.75) * 0.32, 1.2 + Math.sin(a + 0.75) * 0.32, 0.36]]]));
      orb(b, 0.07, GOLD, { at: [0.72, 1.2, 0.32] }, 6, 4);
      // Carretéis de linha.
      for (const [x, z, color] of [[0.3, 0.42, RED], [0.05, 0.55, BLUE]] as const) {
        b.cylinder(0.11, 0.11, 0.22, color, { at: [x, 0.13, z] }, 8);
        for (const y of [0.02, 0.24]) b.cylinder(0.15, 0.15, 0.04, WOOD_LIGHT, { at: [x, y, z] }, 8);
      }
    },
    airy(b) {
      b.group({ rot: [0, 0.775, 0] }, () => {
        kite(b, [-1.15, 1.25, 0], 0.95, [0x54c08a, YELLOW], 0.35);
        kite(b, [0.55, 1.75, 0], 0.85, [0xe85f94, WHITE], -0.25);
        kite(b, [1.9, 0.95, 0], 0.8, [PURPLE, 0xffb347], -0.45);
        for (const [x, y] of [[-1.15, 1.3], [0.55, 1.8], [1.9, 1]] as const) tube(b, [[x, y, -0.02], [x * 0.45, y * 0.45 - 0.1, 0], [0, -0.25, 0]], [0.012, 0.012], WHITE, 4, 3);
      });
    },
  },
  primavera: {
    hull: PINK, band: CREAM, trim: LEAF, roof: [0xf7a9bf, CREAM], flags: [YELLOW, PINK, WHITE, 0xb08be0],
    extra: trimFlowers([YELLOW, WHITE, 0xb08be0]),
    piece(b) {
      // Três flores de cada porto, grandes como guarda-sóis.
      b.box([1.5, 0.36, 0.6], WOOD, { at: [0, 0.18, 0] }, 0);
      b.box([1.54, 0.08, 0.64], WOOD_LIGHT, { at: [0, 0.36, 0] }, 0);
      const bloom = (x: number, y: number, z: number, r: number, color: number, lean: number): void => {
        tube(b, [[x * 0.6, 0.3, z], [x * 0.75, y * 0.6, z - 0.05], [x, y, z - 0.06]], [0.045, 0.04, 0.035], PINE, 4, 5);
        b.group({ at: [x, y, z], rot: [0.95, 0, -lean] }, () => {
          around(8, (a) => orb(b, r * 0.42, color, { at: [Math.cos(a) * r * 0.62, 0, Math.sin(a) * r * 0.62], rot: [0, -a, 0], scale: [1.2, 0.35, 0.75] }, 5, 3));
          orb(b, r * 0.36, color === YELLOW ? ORANGE : YELLOW, { at: [0, 0.04, 0], scale: [1, 0.6, 1] }, 8, 5);
        });
      };
      bloom(0, 1.55, 0.02, 0.5, WHITE, 0);
      bloom(-0.62, 1.06, 0.14, 0.42, YELLOW, -0.25);
      bloom(0.62, 1.12, 0.14, 0.42, 0xb08be0, 0.25);
      for (let i = 0; i < 4; i++) tuft(b, 0.22, i % 2 ? LEAF : LEAF_LIGHT, [-0.54 + i * 0.36, 0.44, i % 2 ? 0.16 : -0.06]);
      for (const [x, color] of [[-0.3, RED], [0.32, RED]] as const) {
        b.cylinder(0.02, 0.02, 0.4, PINE, { at: [x, 0.62, 0.22] }, 4);
        lathe(b, color, [[0.03, 0.76], [0.12, 0.84], [0.1, 1], [0.13, 1.05]], 7, { at: [x, 0, 0.22] });
      }
    },
  },
  regata: {
    hull: 0x2f5f9e, band: WHITE, trim: RED, roof: [RED, WHITE], flags: [RED, WHITE, 0x2f5f9e],
    piece(b) {
      // Taça esperando quem chegar, primeiro ou último.
      b.cylinder(0.3, 0.34, 0.24, WOOD_DARK, { at: [0.62, 0.12, 0.3] }, 10);
      lathe(b, GOLD, [[0.17, 0.24], [0.07, 0.34], [0.06, 0.5], [0.22, 0.62], [0.29, 0.86], [0.27, 0.92]], 11, { at: [0.62, 0, 0.3] });
      for (const s of [-1, 1]) b.add(new TorusGeometry(0.12, 0.03, 4, 8), GOLD, { at: [0.62 + s * 0.3, 0.76, 0.3] });
    },
    extra(b) {
      sail(b, FORE[2] - 0.06, 1.95, 0.42, 2.3, [WHITE, WHITE, RED]);
      sail(b, FORE[2] + 0.1, -1, 0.85, 1.7, [YELLOW, WHITE]);
      b.cylinder(0.045, 0.045, 2, WOOD_LIGHT, { at: [0, 0.4, FORE[2] - 1], rot: [Math.PI / 2, 0, 0] }, 6);
      b.group({ at: [0.29, 1.02, FORE[2] - 0.72], rot: [0, Math.PI / 2, 0] }, () => star(b, 0.27, 0x2f5f9e, [0, 0, 0]));
    },
  },
  natal: {
    hull: 0x2f7d55, band: WHITE, trim: RED, roof: [WHITE, RED], flags: [RED, WHITE, 0x54a06a, GOLD], lamps: [LAMP, RED, 0x54c08a],
    piece(b) {
      b.cylinder(0.24, 0.19, 0.3, RED, { at: [0, 0.15, 0] }, 10);
      b.cylinder(0.08, 0.08, 0.3, WOOD_DARK, { at: [0, 0.35, 0] }, 6);
      ([[0.78, 0.78, 0.72], [0.62, 0.7, 1.12], [0.44, 0.62, 1.5]] as const).forEach(([r, h, y], i) => {
        b.cone(r, h, i % 2 ? 0x4a9c63 : 0x37855a, { at: [0, y, 0], rot: [0, i, 0] }, 11);
        around(6 - i, (a, k) => orb(b, 0.085, [GOLD, RED, 0x6cc3ee, WHITE][(k + i) % 4]!, { at: [Math.cos(a) * r * 0.86, y - h * 0.4, Math.sin(a) * r * 0.86] }, 6, 4), i * 0.6 + 0.3);
      });
      star(b, 0.27, GOLD, [0, 1.98, 0.02]);
      gift(b, [-0.62, 0, 0.42], 0.4, 0x4fb3e8, WHITE);
      gift(b, [0.6, 0, 0.46], 0.34, YELLOW, RED);
      gift(b, [0.05, 0, 0.72], 0.26, RED, GOLD);
    },
    extra(b) {
      // Guirlanda na cabine.
      b.group({ at: [CABIN.radius * 0.71, 0.42, CABIN.z + CABIN.radius * 0.71], rot: [0, Math.PI / 4, 0] }, () => {
        b.add(new TorusGeometry(0.2, 0.08, 5, 10), PINE);
        around(5, (a) => orb(b, 0.045, RED, { at: [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.08] }, 5, 3));
        orb(b, 0.08, GOLD, { at: [0, -0.2, 0.08], scale: [1.7, 0.8, 0.7] }, 6, 3);
      });
    },
  },
};

/** O que não muda de festa para festa: borda, convés, cabine redonda e mastros. */
function buildBase(b: ShapeBuilder): void {
  const steps = 14;
  for (const side of [-1, 1]) {
    tube(b, Array.from({ length: steps + 1 }, (_, i) => {
      const g = gunwale(HULL, i / steps);
      return [side * g.x, g.y + 0.02, g.z] as Vec3;
    }), [0.09, 0.09], WOOD_LIGHT, 20, 5);
  }
  const stern = gunwale(HULL, 0);
  b.box([stern.x * 2 + 0.12, 0.15, 0.17], WOOD_LIGHT, { at: [0, stern.y + 0.02, stern.z] }, 0.03);
  const planks = 14;
  for (let i = 0; i < planks; i++) {
    const t = 0.05 + ((i + 0.5) / planks) * 0.86;
    b.box([Math.min(deckHalf(t - 0.03), deckHalf(t + 0.03)) * 1.96, 0.08, 0.31], i % 2 ? WOOD : WOOD_LIGHT, { at: [0, DECK, (t - 0.5) * HULL.length] }, 0);
  }
  b.box([0.16, 0.5, 0.2], WOOD_DARK, { at: [0, 0.52, HULL.length / 2 - 0.02], rot: [0.25, 0, 0] }, 0.04);
  orb(b, 0.12, GOLD, { at: [0, 0.84, HULL.length / 2 + 0.06] }, 8, 5);
  // Cabine redonda, com escotilhas.
  b.group({ at: [0, 0, CABIN.z] }, () => {
    b.cylinder(CABIN.radius, CABIN.radius + 0.02, CABIN.top + 0.2, CREAM, { at: [0, (CABIN.top - 0.2) / 2, 0] }, 18);
    b.cylinder(CABIN.radius + 0.04, CABIN.radius + 0.04, 0.12, WOOD_LIGHT, { at: [0, -0.02, 0] }, 18);
    around(5, (a, i) => {
      if (!i) return;
      b.group({ at: [Math.sin(a) * CABIN.radius, 0.5, Math.cos(a) * CABIN.radius], rot: [0, a, 0] }, () => {
        b.add(new CircleGeometry(0.18, 10), PALETTE.glass, { at: [0, 0, 0.03] });
        b.add(new TorusGeometry(0.19, 0.045, 4, 10), GOLD, { at: [0, 0, 0.02] });
      });
    }, 0.05);
    b.box([0.5, 0.86, 0.08], WOOD_DARK, { at: [0, 0.3, CABIN.radius] }, 0.03);
    b.box([0.38, 0.74, 0.08], TEAL, { at: [0, 0.27, CABIN.radius + 0.02] }, 0);
    b.cylinder(0.045, 0.06, AFT[1] - 1.5, WOOD_DARK, { at: [0, (AFT[1] + 1.55) / 2, 0] }, 7);
  });
  b.cylinder(0.055, 0.08, FORE[1] + 0.3, WOOD_DARK, { at: [0, (FORE[1] - 0.2) / 2, FORE[2]] }, 8);
  for (const [, y, z] of [FORE, AFT]) orb(b, 0.1, GOLD, { at: [0, y + 0.1, z] }, 7, 5);
  // Boias de encostar, dos dois lados.
  for (const side of [-1, 1]) for (const t of [0.24, 0.46, 0.68]) {
    const g = gunwale(HULL, t);
    b.add(new TorusGeometry(0.17, 0.08, 4, 10), WHITE, { at: [side * (g.x + 0.03), g.y - 0.24, g.z], rot: [0, Math.PI / 2 - side * (t - 0.4) * 0.7, 0] });
  }
}

/** Casco pintado, telhado, lanterninhas e a peça da festa. */
function buildCostume(b: ShapeBuilder, theme: Theme): void {
  b.add(hullBand(HULL, 0, 0.74, 20, 3), theme.hull);
  b.add(hullBand(HULL, 0.74, 0.89, 20, 1), theme.band);
  b.add(hullBand(HULL, 0.89, 1, 20, 1), theme.trim);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) orb(b, 0.06, theme.trim, { at: hullPoint(HULL, 0.08 + i * 0.1, 0.815, side) }, 5, 2);
  }
  b.group({ at: [0, CABIN.top, CABIN.z] }, () => {
    gores(b, [[0, 0.62], [0.34, 0.46], [0.74, 0.16], [1.02, -0.02], [1.02, -0.16]], 12, theme.roof);
    orb(b, 0.12, GOLD, { at: [0, 0.62, 0] }, 7, 4);
  });
  // Flâmula no mastro da frente.
  facets(b, theme.trim, [[[0, FORE[1] + 0.02, FORE[2] - 0.05], [0, FORE[1] - 0.16, FORE[2] - 0.72], [0, FORE[1] - 0.36, FORE[2] - 0.05]]], { at: [0, 0.42, 0] });
  b.cylinder(0.025, 0.025, 0.4, WOOD_DARK, { at: [0, FORE[1] + 0.26, FORE[2]] }, 5);
  // Lanterninhas do mastro até a proa e do telhado até a popa.
  const lamps = theme.lamps ?? [LAMP];
  const ends: readonly (readonly [Vec3, Vec3])[] = [[FORE, [0, 0.8, HULL.length / 2]], [AFT, [0, 0.62, -HULL.length / 2]]];
  ends.forEach(([top, low], k) => {
    line(b, top, low, 0.16, 4);
    for (let i = 0; i < 3; i++) lampion(b, lerp(top, low, 0.24 + i * 0.24, 0.16), 0.13, lamps[(i + k) % lamps.length]!);
  });
  b.group({ at: [0, DECK + 0.04, 0.52], rot: [0, -LAYOUT.festivalBoat.rotation, 0] }, () => theme.piece(b));
  theme.extra?.(b);
}

/** O varal entre os mastros, contado do ponto médio, em volta do qual ele balança. */
const SWING: Vec3 = [0, (FORE[1] + AFT[1]) / 2, (FORE[2] + AFT[2]) / 2];
function buildSwing(b: ShapeBuilder, theme: Theme): void {
  const [from, to]: Vec3[] = [FORE, AFT].map(([x, y, z]) => [x, y - SWING[1], z - SWING[2]] as Vec3);
  line(b, from!, to!, 0.34, 8);
  const count = 8;
  const [w, h] = [0.155, 0.44];
  for (let i = 0; i < count; i++) {
    const [, y, z] = lerp(from!, to!, (i + 0.5) / count, 0.34);
    const color = theme.flags[i % theme.flags.length]!;
    const [a, c]: Vec3[] = [[0, y, z + w], [0, y, z - w]];
    if (theme.notched) facets(b, color, [[a!, c!, [0, y - h, z - w], [0, y - h * 0.62, z]], [a!, [0, y - h * 0.62, z], [0, y - h, z + w]]]);
    else facets(b, color, [[a!, c!, [0, y - h, z]]]);
  }
  theme.airy?.(b);
}

const built = (draw: Draw, name: string): Mesh => {
  const b = new ShapeBuilder();
  draw(b);
  const mesh = b.build(name);
  // Casco, velas e bandeirinhas são cascas: aparecem dos dois lados.
  mesh.material = hullMaterial;
  return mesh;
};

/** A que distância do cais o barco dá meia-volta para encostar de ré, já fora das boias. */
const TURN = [7, 13] as const;

/** O Barco da Festa: atraca ao lado do cais nos dias de festa, enfeitado com o tema dela. */
export function createFestivalBoat(): FestivalBoatEntity {
  const { u, v, route: stops, seconds } = LAYOUT.festivalBoat;
  const route = new CatmullRomCurve3([[u, v] as const, ...stops].map(([x, z]) => new Vector3(x, 0, z)));
  const length = route.getLength();
  const group = new Group();
  group.name = 'festival-boat';
  group.visible = false;
  group.rotation.order = 'YXZ';

  const hidden = new MeshBasicMaterial({ visible: false });
  const zones = ([[[3.4, 1.9, 6], 0.4], [[1.8, 2.4, 4.2], 2.4]] as const).map(([size, y]) => {
    const zone = new Mesh(new BoxGeometry(...size), hidden);
    zone.position.y = y;
    group.add(zone);
    return zone;
  });
  const pickables: Object3D[] = [];

  let base: Mesh | undefined;
  let costume: Mesh | undefined;
  let swing: Mesh | undefined;
  let dressed: FestivalId | null = null;
  // Zero é atracado; um é longe, no mar.
  let [goal, trip] = [1, 1];

  const undress = (): void => {
    for (const mesh of [costume, swing]) {
      if (!mesh) continue;
      group.remove(mesh);
      mesh.geometry.dispose();
    }
    costume = swing = undefined;
    dressed = null;
  };
  const dress = (id: FestivalId): void => {
    undress();
    if (!base) group.add((base = built(buildBase, 'festival-hull')));
    costume = built((b) => buildCostume(b, THEMES[id]), 'festival-costume');
    swing = built((b) => buildSwing(b, THEMES[id]), 'festival-swing');
    swing.position.set(...SWING);
    group.add(costume, swing);
    dressed = id;
  };

  const place = (dt: number, time: number): void => {
    const appearing = !group.visible;
    group.visible = trip < 1;
    if (trip === 1) return goal === 1 ? undress() : undefined;
    // Arranca devagar e encosta devagar.
    const along = trip * trip;
    const at = route.getPointAt(along);
    const ahead = route.getTangentAt(along);
    group.position.set(at.x, group.position.y, at.z);
    const heading = Math.atan2(ahead.x, ahead.z) + (goal < trip ? Math.PI * MathUtils.smoothstep(along * length, ...TURN) : 0);
    group.rotation.y = appearing ? heading : MathUtils.damp(group.rotation.y, heading, 3, dt);
    float(group, HULL, AFLOAT, time);
    if (swing) swing.rotation.z = Math.sin(time * 1.4) * 0.12;
  };

  return {
    object: group,
    pickables,
    setFestival(id, instant = false) {
      goal = id ? 0 : 1;
      if (id && id !== dressed) dress(id);
      if (instant && trip !== goal) {
        trip = goal;
        group.visible = false;
        place(0, 0);
      }
      pickables.splice(0, pickables.length, ...(goal === 0 && trip === 0 ? zones : []));
    },
    update(dt, time) {
      if (trip === 1 && goal === 1) return;
      trip = goal > trip ? Math.min(goal, trip + dt / seconds) : Math.max(goal, trip - dt / seconds);
      if (goal === 0 && trip === 0 && !pickables.length) pickables.push(...zones);
      place(dt, time);
    },
  };
}
