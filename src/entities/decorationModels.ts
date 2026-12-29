import { CatmullRomCurve3, LatheGeometry, PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, CylinderGeometry, Vector2, Vector3, type BufferGeometry, type Object3D } from 'three';
import { PALETTE } from '../config/palette';
import type { DecorationId } from '../data/decorations';
import { ShapeBuilder, type PartOptions, type Vec3 } from '../render/ShapeBuilder';
import { GOLD, lantern, smallRoof } from './buildingParts';
import { leaf } from './cropModels';
import { gunwale, hullBand, type HullShape } from './hull';
import { EXTRA_DECORATIONS } from './decorationModelsExtra';

type Draw = (b: ShapeBuilder) => void;
/** Põe a parte móvel no lugar dela naquele instante. */
export type DecorationPose = (part: Object3D, time: number) => void;

const TAU = Math.PI * 2;
const DARK = 0x2d2019;
const LAMP = 0xffd877;
const TERRACOTTA = 0xd0774a;
const SOIL = 0x8a5a3c;
const SKIN = 0xf2c29b;
const CORAL = 0xf07a5c;
const STONE_LIGHT = 0xcfcabd;
const { leaf: LEAF, leafLight: LEAF_LIGHT, pine: PINE, pink: PINK, yellow: YELLOW, red: RED, teal: TEAL, white: WHITE, cream: CREAM, stone: STONE, stoneDark: STONE_DARK, woodDark: WOOD_DARK, wood: WOOD, woodLight: WOOD_LIGHT } = PALETTE;
const { shallow: WATER, foam: FOAM } = PALETTE.water;

/** Esfera com as divisões escolhidas: 8 × 5 gasta 64 triângulos. */
const orb = (b: ShapeBuilder, radius: number, color: number, o: PartOptions = {}, w = 8, h = 5): ShapeBuilder =>
  b.add(new SphereGeometry(radius, w, h), color, o);

/** Copa ou moita de 80 triângulos. */
const puff = (b: ShapeBuilder, radius: number, color: number, at: Vec3, scale?: Vec3): ShapeBuilder => b.blob(radius, color, { at, scale }, 0.12, 1);

/** Moitinha de 20 triângulos. */
const tuft = (b: ShapeBuilder, radius: number, color: number, at: Vec3, scale?: Vec3): ShapeBuilder => b.blob(radius, color, { at, scale }, 0, 0);

/** Margarida de 34 triângulos. */
function flower(b: ShapeBuilder, [x, y, z]: Vec3, radius: number, color: number, tilt: Vec3 = [0.25, 0, 0]): void {
  b.group({ at: [x, y, z], rot: tilt }, () => {
    orb(b, radius, color, { scale: [1, 0.5, 1] }, 6, 3);
    orb(b, radius * 0.45, color === YELLOW ? WHITE : YELLOW, { at: [0, radius * 0.38, 0] }, 5, 2);
  });
}

/** Peça torneada: pontos [raio, altura], de baixo para cima. */
const lathe = (b: ShapeBuilder, color: number, points: readonly (readonly [number, number])[], sides = 14, o: PartOptions = {}): ShapeBuilder =>
  b.add(new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), sides), color, o);

/** Toldo redondo em gomos de cores alternadas: anéis [raio, altura], do topo para a beira. */
function gores(b: ShapeBuilder, rings: readonly (readonly [number, number])[], sides: number, colors: readonly number[]): void {
  for (let i = 0; i < sides; i++) {
    for (let k = 1; k < rings.length; k++) {
      const [[r0, y0], [r1, y1]] = [rings[k - 1]!, rings[k]!];
      b.add(new CylinderGeometry(r0, r1, y0 - y1, 1, 1, true, (i / sides) * TAU, TAU / sides), colors[i % colors.length]!, { at: [0, (y0 + y1) / 2, 0] });
    }
  }
}

/** Tubo que passa pelos pontos e muda de grossura: caudas, braços, troncos, jatos. */
function tube(b: ShapeBuilder, points: readonly Vec3[], radii: readonly number[], color: number, segments = 8, sides = 6): void {
  const g = new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), segments, 1, sides);
  const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')];
  for (let i = 0; i < p.count; i++) {
    const t = (Math.floor(i / (sides + 1)) / segments) * (radii.length - 1);
    const k = Math.min(radii.length - 2, Math.floor(t));
    const less = 1 - (radii[k]! + (radii[k + 1]! - radii[k]!) * (t - k));
    p.setXYZ(i, p.getX(i) - n.getX(i) * less, p.getY(i) - n.getY(i) * less, p.getZ(i) - n.getZ(i) * less);
  }
  b.add(g, color);
}

/** Olho para cada lado do corpo, no eixo z. */
function eyes(b: ShapeBuilder, [x, y, z]: Vec3, radius: number, w = 5, h = 3): void {
  for (const side of [-1, 1]) {
    orb(b, radius, WHITE, { at: [x, y, z * side] }, w, h);
    orb(b, radius * 0.6, DARK, { at: [x + radius * 0.25, y, (z + radius * 0.62) * side] }, w, h);
  }
}

const around = (count: number, draw: (angle: number, index: number) => void, turn = 0): void => {
  for (let i = 0; i < count; i++) draw(turn + (i / count) * TAU, i);
};

const HULL: HullShape = { length: 2.7, beam: 1.15, depth: 0.55, sheer: 0.26 };

const WHALE = {
  dark: 0x55a24c,
  light: 0xb4dc78,
  spine: [[1.58, 0.92, 0], [1.5, 0.92, 0], [0.95, 0.94, 0], [0.4, 0.92, 0], [-0.25, 0.82, 0], [-0.85, 0.66, 0], [-1.35, 0.76, 0], [-1.6, 1.2, 0], [-1.64, 1.9, 0]] as Vec3[],
  radii: [0.01, 0.5, 0.67, 0.76, 0.79, 0.78, 0.74, 0.68, 0.61, 0.52, 0.42, 0.34, 0.27, 0.21, 0.16, 0.1],
};

/** Ponto da pele: `t` vai da cabeça à cauda e o ângulo, da frente (0) ao lado de trás (π), pelas costas. */
function whaleSkin(t: number, angle: number): Vec3 {
  const p = new CatmullRomCurve3(WHALE.spine.map((s) => new Vector3(...s))).getPointAt(t);
  const at = t * (WHALE.radii.length - 1);
  const k = Math.floor(at);
  const r = WHALE.radii[k]! + (WHALE.radii[k + 1]! - WHALE.radii[k]!) * (at - k);
  return [p.x, p.y + Math.sin(angle) * r, Math.cos(angle) * r];
}

function carouselFish(b: ShapeBuilder, color: number): void {
  orb(b, 0.3, color, { scale: [1.25, 0.85, 0.55] });
  for (const s of [-1, 1]) b.cone(0.17, 0.32, color, { at: [-0.45, s * 0.1, 0], rot: [0, 0, -Math.PI / 2 - s * 0.55], scale: [1, 1, 0.35] }, 4);
  b.cone(0.13, 0.24, CREAM, { at: [-0.02, 0.29, 0], rot: [0, 0, 0.35], scale: [1, 1, 0.3] }, 4);
  b.box([0.2, 0.07, 0.36], CREAM, { at: [0, 0.2, 0] }, 0);
  eyes(b, [0.22, 0.06, 0.1], 0.05);
}

function seahorse(b: ShapeBuilder, color: number): void {
  tube(b, [[0.16, 0.42, 0], [0.02, 0.4, 0], [-0.08, 0.2, 0], [0.04, -0.06, 0], [0, -0.32, 0], [0.12, -0.46, 0], [0.2, -0.36, 0], [0.13, -0.29, 0]], [0.09, 0.15, 0.12, 0.2, 0.12, 0.07, 0.05, 0.03], color, 11, 6);
  b.cone(0.07, 0.24, color, { at: [0.3, 0.37, 0], rot: [0, 0, -1.8] }, 5);
  for (const [x, y] of [[-0.02, 0.58], [-0.15, 0.45], [-0.19, 0.26]] as const) b.cone(0.07, 0.16, CREAM, { at: [x, y, 0], rot: [0, 0, 0.5 - x * -3], scale: [1, 1, 0.4] }, 4);
  b.box([0.24, 0.07, 0.34], CREAM, { at: [-0.02, 0.08, 0], rot: [0, 0, 0.2] }, 0);
  eyes(b, [0.13, 0.46, 0.08], 0.045);
}

const MODELS: Record<DecorationId, { body: Draw; moving?: [Draw, DecorationPose] }> = {
  ...EXTRA_DECORATIONS,
  stones: {
    body(b) {
      orb(b, 0.4, STONE_DARK, { at: [0, 0.15, 0], rot: [0, 0.4, 0.05], scale: [1.05, 0.58, 0.9] });
      orb(b, 0.29, STONE, { at: [0.03, 0.47, 0], rot: [0, 1, -0.08], scale: [1.05, 0.55, 0.9] });
      orb(b, 0.19, STONE_LIGHT, { at: [-0.02, 0.72, 0.01], rot: [0, 0, 0.1], scale: [1.05, 0.68, 0.95] });
      orb(b, 0.17, STONE_LIGHT, { at: [0.4, 0.05, 0.2], scale: [1, 0.65, 0.85] }, 6, 4);
      for (const [a, k] of [[0.3, 1], [1.1, 0.8], [1.9, 1]] as const) b.add(leaf(0.38 * k, 0.13, 0.06, 0), LEAF_LIGHT, { at: [-0.3, 0, 0.3], rot: [0, a * 2, 1.1] });
    },
  },
  fence: {
    body(b) {
      // A ripa do meio é a mais alta; em sequência, a cerca ondula.
      [0.62, 0.7, 0.75, 0.7, 0.62].forEach((h, i) => {
        const x = (i - 2) * 0.28;
        b.add(new CylinderGeometry(0.085, 0.085, h + 0.2, 6, 1, true), 0xffffff, { at: [x, h / 2 - 0.1, 0], scale: [1, 1, 0.75] });
        b.cone(0.085, 0.13, 0xffffff, { at: [x, h + 0.065, 0], scale: [1, 1, 0.75] }, 6);
      });
      // Um pouco mais compridas que a peça: a vizinha se emenda sem fresta.
      for (const y of [0.22, 0.48]) b.box([1.44, 0.09, 0.05], WOOD_LIGHT, { at: [0, y, 0] }, 0);
    },
  },
  flowerbed: {
    body(b) {
      b.box([1.6, 0.2, 0.86], SOIL, { at: [0, 0.08, 0] }, 0);
      for (const z of [-0.45, 0.45]) b.box([1.7, 0.5, 0.09], WOOD, { at: [0, 0, z] }, 0);
      for (const x of [-0.83, 0.83]) b.box([0.09, 0.5, 0.9], WOOD_LIGHT, { at: [x, 0, 0] }, 0);
      const colors = [RED, YELLOW, PINK, WHITE];
      for (let i = 0; i < 12; i++) {
        const [x, z] = [-0.62 + (i % 6) * 0.25, i < 6 ? -0.2 : 0.2];
        const y = (i < 6 ? 0.58 : 0.44) + Math.sin(i * 2.1) * 0.05;
        if (i % 2) tuft(b, 0.24, i % 4 > 1 ? LEAF : LEAF_LIGHT, [x - 0.12, 0.26, z], [1.1, 0.85, 0.9]);
        b.cylinder(0.02, 0.02, y - 0.2, PINE, { at: [x, 0.1 + y / 2, z] }, 3);
        flower(b, [x, y, z], 0.125, colors[(i + (i < 6 ? 0 : 2)) % 4]!, [0.35, 0, Math.sin(i * 1.7) * 0.2]);
      }
    },
  },
  flowerpot: {
    body(b) {
      b.cylinder(0.27, 0.18, 0.36, TERRACOTTA, { at: [0, 0.17, 0] }, 9);
      b.cylinder(0.31, 0.3, 0.09, 0xe08c5a, { at: [0, 0.37, 0] }, 9);
      orb(b, 0.3, LEAF, { at: [0, 0.54, 0], scale: [1, 0.85, 1] }, 7, 4);
      flower(b, [-0.15, 0.7, 0.14], 0.15, PINK, [0.5, 0, 0.35]);
      flower(b, [0.17, 0.66, 0.13], 0.15, RED, [0.5, 0, -0.4]);
      flower(b, [0.02, 0.8, -0.1], 0.15, WHITE, [-0.1, 0, 0]);
    },
  },
  bench: {
    body(b) {
      for (let i = 0; i < 3; i++) b.box([1.6, 0.08, 0.17], i % 2 ? WOOD : WOOD_LIGHT, { at: [0, 0.46, -0.14 + i * 0.19] }, 0.03);
      for (let i = 0; i < 3; i++) b.box([1.6, 0.14, 0.06], i % 2 ? WOOD : WOOD_LIGHT, { at: [0, 0.64 + i * 0.17, -0.27 - i * 0.045], rot: [-0.25, 0, 0] }, 0.03);
      for (const x of [-0.66, 0.66]) {
        b.box([0.09, 1.2, 0.09], PALETTE.iron, { at: [x, 0.41, -0.315], rot: [-0.17, 0, 0] }, 0);
        b.box([0.09, 0.88, 0.09], PALETTE.iron, { at: [x, 0.24, 0.26] }, 0);
        b.box([0.12, 0.06, 0.62], WOOD_DARK, { at: [x, 0.7, 0] }, 0.02);
      }
    },
  },
  topiary: {
    body(b) {
      b.box([0.56, 0.36, 0.56], TERRACOTTA, { at: [0, 0.13, 0] });
      b.cylinder(0.05, 0.07, 1, WOOD_DARK, { at: [0, 0.7, 0] }, 4);
      orb(b, 0.43, LEAF, { at: [0, 0.74, 0], scale: [1, 0.95, 1] }, 9, 6);
      orb(b, 0.29, LEAF_LIGHT, { at: [0, 1.36, 0] }, 8, 5);
    },
  },
  lamp: {
    body(b) {
      const iron = 0x3d5a57;
      b.cylinder(0.14, 0.22, 0.24, iron, { at: [0, 0.08, 0] }, 8);
      b.cylinder(0.045, 0.065, 1.75, iron, { at: [0, 1, 0] }, 6);
      b.box([0.62, 0.05, 0.05], iron, { at: [0, 1.5, 0] }, 0);
      b.cylinder(0.12, 0.06, 0.1, iron, { at: [0, 1.9, 0] }, 6);
      b.cylinder(0.23, 0.15, 0.38, LAMP, { at: [0, 2.13, 0] }, 6);
      b.cone(0.27, 0.2, iron, { at: [0, 2.41, 0] }, 6);
      orb(b, 0.06, GOLD, { at: [0, 2.52, 0] }, 5, 3);
      // Uma floreirinha pendurada de cada lado.
      for (const x of [-0.29, 0.29]) {
        tuft(b, 0.15, LEAF, [x, 1.35, 0]);
        tuft(b, 0.09, x < 0 ? PINK : RED, [x, 1.44, 0.07]);
      }
    },
  },
  flag: {
    body(b) {
      b.cylinder(0.42, 0.5, 0.4, STONE_DARK, { at: [0, -0.04, 0] }, 9);
      b.cylinder(0.28, 0.33, 0.2, STONE_LIGHT, { at: [0, 0.24, 0] }, 9);
      b.cylinder(0.045, 0.07, 3.3, WHITE, { at: [0, 1.85, 0] }, 7);
      orb(b, 0.11, GOLD, { at: [0, 3.55, 0] });
      around(5, (a, i) => flower(b, [Math.cos(a) * 0.4, 0.22, Math.sin(a) * 0.4], 0.09, i % 2 ? RED : YELLOW), 0.3);
    },
    moving: [
      (b) => {
        const band = (height: number, y: number, color: number): void => {
          const g = new PlaneGeometry(1.3, height, 6, 1);
          const p = g.getAttribute('position');
          for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.65) * 4.4) * 0.08);
          g.computeVertexNormals();
          b.add(g, color, { at: [0.69, y, 0] });
        };
        band(0.14, 0.37, CREAM);
        band(0.6, 0, TEAL);
        band(0.14, -0.37, CREAM);
        orb(b, 0.2, GOLD, { at: [0.74, 0, 0], scale: [1.35, 0.8, 0.5] });
        b.cone(0.14, 0.22, GOLD, { at: [0.42, 0, 0.05], rot: [0, 0, -Math.PI / 2], scale: [1, 1, 0.6] }, 4);
      },
      (part, time) => {
        part.position.y = 3;
        part.rotation.set(0, Math.sin(time * 1.3) * 0.16, Math.sin(time * 2.1) * 0.02);
      },
    ],
  },
  umbrella: {
    body(b) {
      b.group({ rot: [0, 0, 0.07] }, () => {
        b.cylinder(0.04, 0.045, 2.5, WHITE, { at: [0, 1.15, 0] }, 6);
        gores(b, [[0, 2.5], [0.62, 2.3], [1.18, 1.94], [1.2, 1.83]], 10, [RED, CREAM]);
        orb(b, 0.08, GOLD, { at: [0, 2.53, 0] }, 6, 4);
      });
      tuft(b, 0.26, PALETTE.sand, [0, 0.02, 0], [1, 0.5, 1]);
      // Espreguiçadeira: na areia inclinada, os pés se enterram e o assento continua à vista.
      b.group({ at: [0.9, 0, 0.2] }, () => {
        for (const x of [-0.29, 0.29]) for (const z of [-0.3, 0.52]) b.box([0.07, 0.6, 0.07], WOOD_DARK, { at: [x, 0, z] }, 0);
        b.box([0.68, 0.07, 1], WOOD_LIGHT, { at: [0, 0.3, 0.12] }, 0.02);
        for (let i = 0; i < 4; i++) b.box([0.58, 0.07, 0.24], i % 2 ? WHITE : PALETTE.blue, { at: [0, 0.35, 0.49 - i * 0.24] }, 0);
        b.group({ at: [0, 0.34, -0.36], rot: [0.75, 0, 0] }, () => {
          b.box([0.68, 0.06, 0.52], WOOD_LIGHT, { at: [0, 0, -0.24] }, 0.02);
          for (let i = 0; i < 2; i++) b.box([0.58, 0.07, 0.25], i ? WHITE : PALETTE.blue, { at: [0, 0.04, -0.13 - i * 0.24] }, 0);
          b.box([0.44, 0.12, 0.16], YELLOW, { at: [0, 0.1, -0.38] }, 0.05);
        });
      });
      // Bola de praia em gomos.
      around(6, (a, i) => b.add(new SphereGeometry(0.2, 1, 6, a, TAU / 6), [RED, WHITE, YELLOW, WHITE, TEAL, WHITE][i]!, { at: [-0.28, 0.19, 0.36], rot: [0.4, 0, 0.3] }));
    },
  },
  buoys: {
    body(b) {
      b.cylinder(0.075, 0.09, 1.35, WOOD_DARK, { at: [0, 0.62, -0.05] }, 6);
      around(4, (a, i) => b.add(new TorusGeometry(0.35, 0.115, 4, 3, TAU / 4), i % 2 ? WHITE : RED, { at: [0, 0.96, 0.11], rot: [-0.08, 0, a + 0.4] }));
      for (const [x, z, color, lean] of [[-0.36, 0.14, YELLOW, 0.2], [0.38, 0.16, TEAL, -0.25]] as const) {
        b.group({ at: [x, 0, z], rot: [0.15, 0, lean] }, () => {
          b.cylinder(0.22, 0.17, 0.36, color, { at: [0, 0.16, 0] }, 7);
          b.add(new CylinderGeometry(0.235, 0.215, 0.13, 7, 1, true), WHITE, { at: [0, 0.22, 0] });
          b.cone(0.22, 0.34, color, { at: [0, 0.51, 0] }, 7);
        });
      }
    },
  },
  garland: {
    body(b) {
      for (const x of [-2, 2]) {
        b.cylinder(0.05, 0.08, 3.05, WOOD_DARK, { at: [x, 1.15, 0] }, 6);
        b.cylinder(0.26, 0.17, 0.5, TERRACOTTA, { at: [x, 0.02, 0] }, 8);
        around(3, (a, i) => tuft(b, 0.13, i ? LEAF : LEAF_LIGHT, [x + Math.cos(a) * 0.12, 0.33, Math.sin(a) * 0.12]));
        orb(b, 0.09, GOLD, { at: [x, 2.72, 0] }, 6, 4);
      }
    },
    moving: [
      (b) => {
        const drop = (t: number): number => -Math.sin(t * Math.PI) * 0.42;
        const colors = [YELLOW, RED, TEAL, PINK];
        for (let i = 0; i < 10; i++) {
          const [t0, t1] = [i / 10, (i + 1) / 10];
          const [y0, y1] = [drop(t0), drop(t1)];
          b.box([Math.hypot(0.4, y1 - y0) + 0.01, 0.03, 0.03], PALETTE.iron, { at: [(t0 + t1) * 2 - 2, (y0 + y1) / 2, 0], rot: [0, 0, Math.atan2(y1 - y0, 0.4)] }, 0);
          if (!i) continue;
          b.box([0.08, 0.07, 0.08], PALETTE.iron, { at: [t0 * 4 - 2, y0 - 0.04, 0] }, 0);
          orb(b, 0.125, colors[i % 4]!, { at: [t0 * 4 - 2, y0 - 0.17, 0], scale: [1, 1.2, 1] }, 6, 4);
        }
      },
      (part, time) => {
        part.position.y = 2.62;
        part.rotation.x = Math.sin(time * 1.5) * 0.12;
      },
    ],
  },
  picnic: {
    body(b) {
      for (const z of [-0.29, 0, 0.29]) b.box([1.7, 0.08, 0.28], z ? WOOD_LIGHT : WOOD, { at: [0, 0.74, z] }, 0.03);
      for (const z of [-0.66, 0.66]) b.box([1.6, 0.08, 0.27], WOOD_LIGHT, { at: [0, 0.42, z] }, 0.03);
      for (const x of [-0.55, 0.55]) {
        b.box([0.1, 0.07, 1.45], WOOD_DARK, { at: [x, 0.36, 0] }, 0);
        for (const s of [-1, 1]) b.box([0.1, 1.05, 0.1], WOOD_DARK, { at: [x, 0.26, s * 0.37], rot: [-s * 0.42, 0, 0] }, 0);
      }
      // Toalha xadrez, caindo na frente e atrás.
      b.box([1.05, 0.03, 0.9], WHITE, { at: [0, 0.79, 0] }, 0);
      for (const z of [-0.45, 0.45]) b.box([1.05, 0.2, 0.03], WHITE, { at: [0, 0.71, z] }, 0);
      for (let i = 0; i < 15; i++) if (i % 2 === 0) b.box([0.21, 0.02, 0.31], RED, { at: [((i % 5) - 2) * 0.21, 0.8, (Math.floor(i / 5) - 1) * 0.3] }, 0);
      for (const z of [-0.46, 0.46]) for (const x of [-0.21, 0.21]) b.box([0.21, 0.2, 0.03], RED, { at: [x, 0.71, z] }, 0);
      // Melancia, jarra de suco e cesta.
      b.group({ at: [-0.3, 0.82, 0.12], rot: [0, 0.4, 0] }, () => {
        b.add(new SphereGeometry(0.22, 8, 3, 0, TAU, Math.PI / 2, Math.PI / 2), PINE, { at: [0, 0.2, 0] });
        b.cylinder(0.21, 0.21, 0.02, RED, { at: [0, 0.2, 0] }, 8);
      });
      b.cylinder(0.09, 0.11, 0.26, 0xffa63d, { at: [0.08, 0.94, -0.18] }, 7);
      b.box([0.34, 0.2, 0.26], WOOD, { at: [0.45, 0.91, 0.02], rot: [0, -0.3, 0] }, 0.04);
      b.add(new TorusGeometry(0.14, 0.025, 3, 6, Math.PI), WOOD_DARK, { at: [0.45, 1, 0.02], rot: [0, -0.3, 0] });
    },
  },
  palm: {
    body(b) {
      for (const [x, z, h, lean] of [[0, 0, 3, 0.42], [0.9, 0.6, 2.25, 0.36]] as const) {
        const side = x ? 1 : -1;
        const parts = 6;
        b.cylinder(0.14, 0.15, 0.4, 0xa87548, { at: [x, -0.15, z] }, 6);
        for (let i = 0; i < parts; i++) {
          const at = (t: number): number => x + side * lean * t ** 2.2;
          const [t0, t1] = [i / parts, (i + 1) / parts];
          b.cylinder(0.1, 0.145 - t0 * 0.03, h / parts + 0.05, i % 2 ? 0xc99763 : 0xa87548, { at: [(at(t0) + at(t1)) / 2, (t0 + t1) * h / 2 - 0.03, z], rot: [0, 0, -Math.atan2(at(t1) - at(t0), h / parts)] }, 6);
        }
        const top: Vec3 = [x + side * lean, h, z];
        const size = h * 0.42;
        around(9, (a, i) => b.add(leaf(size * (i % 2 ? 1 : 0.9), 0.42, size * 0.3, size * (i % 2 ? 0.42 : 0.15), 4), i % 2 ? LEAF : LEAF_LIGHT, { at: top, rot: [0, a, 0] }), x);
        around(3, (a) => orb(b, 0.12, WOOD_DARK, { at: [top[0] + Math.cos(a) * 0.13, h - 0.12, z + Math.sin(a) * 0.13] }, 6, 4), 0.6);
      }
    },
  },
  well: {
    body(b) {
      lathe(b, STONE_DARK, [[0.76, -0.35], [0.7, 0.5], [0.5, 0.5], [0.5, 0.2]], 12);
      around(8, (a, i) => b.box([0.5, 0.2, 0.3], i % 2 ? STONE_LIGHT : STONE, { at: [Math.cos(a) * 0.62, 0.55, Math.sin(a) * 0.62], rot: [0, Math.PI / 2 - a, 0] }));
      around(6, (a, i) => b.box([0.28, 0.17, 0.08], i % 2 ? STONE : STONE_LIGHT, { at: [Math.cos(a) * 0.7, i % 2 ? 0.14 : 0.32, Math.sin(a) * 0.7], rot: [0, Math.PI / 2 - a, 0] }, 0), 0.2);
      b.cylinder(0.52, 0.52, 0.02, PALETTE.blue, { at: [0, 0.38, 0] }, 8);
      for (const x of [-0.62, 0.62]) b.box([0.12, 1.4, 0.12], WOOD_DARK, { at: [x, 1.2, 0] }, 0);
      b.cylinder(0.07, 0.07, 1.3, WOOD_LIGHT, { at: [0, 1.36, 0], rot: [0, 0, Math.PI / 2] }, 5);
      b.cylinder(0.015, 0.015, 0.36, PALETTE.rope, { at: [0.1, 1.16, 0] }, 3);
      b.cylinder(0.14, 0.11, 0.22, TEAL, { at: [0.1, 0.9, 0] }, 7);
      b.group({ rot: [0, Math.PI / 2, 0] }, () => smallRoof(b, 1.15, 1.45, 1.78, 0.5, [PALETTE.roof, PALETTE.roofDark]));
    },
  },
  cherry: {
    body(b) {
      const bark = 0x7d4f42;
      tube(b, [[0, -0.1, 0], [0.05, 0.5, 0.02], [-0.04, 1.15, 0], [0.12, 1.85, 0], [0.3, 2.5, 0]], [0.3, 0.19, 0.16, 0.13, 0.06], bark, 6, 7);
      tube(b, [[-0.03, 1.05, 0], [-0.3, 1.6, 0.12], [-0.55, 2.35, 0.15]], [0.11, 0.1, 0.05], bark, 3, 5);
      tuft(b, 0.17, LEAF, [-0.3, 0.05, 0.22], [1.2, 0.8, 1]);
      // Pétalas caídas.
      around(11, (a, i) => b.add(leaf(0.16, 0.13, 0.03, 0), i % 2 ? 0xffd9e3 : 0xf7a9bf, { at: [Math.cos(a) * (0.37 + (i % 3) * 0.08), 0.05, Math.sin(a) * (0.37 + (i % 3) * 0.08)], rot: [0, i * 2, 0] }), 0.4);
    },
    moving: [
      (b) => {
        const [dark, mid, light] = [0xee8fac, 0xf7a9bf, 0xffcfdc];
        for (const [x, y, z, r, color, detail] of [
          [-0.6, 0.76, 0, 0.74, mid, 2], [0.05, 1.32, -0.08, 0.74, light, 2], [0.7, 0.84, -0.05, 0.66, dark, 1],
          [0.16, 0.64, 0.58, 0.55, mid, 1], [0.05, 0.75, -0.72, 0.52, dark, 1], [0.72, 1.22, 0.3, 0.36, light, 1],
        ] as const) b.blob(r, color, { at: [x, y, z], scale: [1, 0.86, 1] }, 0.06, detail);
        for (const [x, y, z] of [[-0.75, 0.42, 0.62], [-1, 1.15, 0.35]] as const) tuft(b, 0.17, light, [x, y, z]);
      },
      (part, time) => {
        part.position.y = 1.72;
        part.rotation.set(Math.cos(time * 0.8) * 0.012, 0, Math.sin(time * 1.1) * 0.02);
      },
    ],
  },
  arch: {
    body(b) {
      const rise = 1.5;
      for (const x of [-1.1, 1.1]) for (const z of [-0.17, 0.17]) b.box([0.08, rise + 0.3, 0.08], WHITE, { at: [x, rise / 2 - 0.15, z] }, 0);
      for (const x of [-1.1, 1.1]) for (const y of [0.3, 0.75, 1.2]) b.box([0.05, 0.05, 0.4], WHITE, { at: [x, y, 0] }, 0);
      b.add(new TorusGeometry(1.1, 0.05, 4, 10, Math.PI), WHITE, { at: [0, rise, 0], scale: [1, 1, 3] });
      // A trepadeira sobe pelos dois lados e se fecha no alto.
      const spot = (t: number): [number, number] => {
        const s = Math.abs(t) * (rise + (Math.PI / 2) * 1.1);
        const a = Math.max(0, s - rise) / 1.1;
        return [Math.sign(t) * 1.1 * Math.cos(a), Math.min(s, rise) + 1.1 * Math.sin(a)];
      };
      const colors = [PINK, WHITE, 0xe85f94, PINK, YELLOW];
      for (let i = 0; i < 14; i++) {
        const [x, y] = spot((i % 2 ? 1 : -1) * (1 - (i + 0.3) / 15.5));
        tuft(b, 0.23, i % 3 ? LEAF : LEAF_LIGHT, [x, y, i % 4 < 2 ? 0.07 : -0.07], [1, 1, 1.25]);
      }
      for (let i = 0; i < 20; i++) {
        const [x, y] = spot(((i % 2 ? 1 : -1) * (i + 0.6)) / 21.2);
        const z = [0.23, -0.23, 0.26, 0.18, -0.25][Math.floor(i / 2) % 5]!;
        tuft(b, 0.155, colors[i % 5]!, [x * 1.03, y + (y > rise ? 0.1 : 0), z], [1, 1, 0.75]);
      }
    },
  },
  statue: {
    body(b) {
      b.box([1.7, 0.6, 1.2], STONE_DARK, { at: [0, -0.04, 0] }, 0.1);
      b.box([1.4, 0.34, 0.95], STONE_LIGHT, { at: [0, 0.4, 0] }, 0.08);
      b.box([0.6, 0.18, 0.04], GOLD, { at: [0, 0.4, 0.48] }, 0);
      // Onda de onde o peixe salta.
      for (const [x, z, r] of [[-0.45, 0.12, 0.22], [-0.12, 0.2, 0.18], [-0.3, -0.18, 0.2], [0.12, -0.08, 0.15]] as const) tuft(b, r, x < -0.2 ? WATER : FOAM, [x, 0.62, z]);
      b.group({ at: [0.05, 1.5, 0], rot: [0, 0, 0.7] }, () => {
        b.sphere(0.52, GOLD, { scale: [1.45, 0.82, 0.55] });
        orb(b, 0.45, 0xffe08a, { at: [0.05, -0.1, 0], scale: [1.35, 0.72, 0.56] });
        for (const s of [-1, 1]) b.cone(0.3, 0.6, 0xf2a93b, { at: [-0.88, s * 0.19, 0], rot: [0, 0, -Math.PI / 2 - s * 0.6], scale: [1, 1, 0.32] }, 4);
        b.cone(0.32, 0.46, 0xf2a93b, { at: [-0.05, 0.48, 0], rot: [0, 0, 0.5], scale: [1, 1, 0.25] }, 4);
        for (const s of [-1, 1]) b.cone(0.16, 0.36, 0xf2a93b, { at: [-0.02, -0.12, s * 0.33], rot: [s * 0.6, 0, 2.2], scale: [1, 1, 0.35] }, 4);
        eyes(b, [0.46, 0.1, 0.17], 0.1, 7, 5);
      });
    },
  },
  boatbed: {
    body(b) {
      b.group({ at: [0, 0.42, 0], rot: [0, Math.PI / 2, 0] }, () => {
        b.add(hullBand(HULL, 0, 0.62, 10, 2), CREAM);
        b.add(hullBand(HULL, 0.62, 1, 10, 1), PALETTE.blue);
        orb(b, 0.5, SOIL, { at: [0, -0.07, -0.12], scale: [0.98, 0.2, 2.3] }, 8, 3);
        const prow = gunwale(HULL, 1);
        b.box([0.1, 0.34, 0.12], WOOD_DARK, { at: [0, prow.y + 0.02, prow.z - 0.03] }, 0);
        b.box([0.9, 0.06, 0.2], WOOD_LIGHT, { at: [0, 0.12, -1.08] }, 0);
      });
      // Remo encostado e um mar de flores.
      const colors = [PINK, YELLOW, RED, WHITE, PINK, 0xb07fd6];
      for (let i = 0; i < 13; i++) {
        const x = -0.86 + i * 0.145;
        const z = [0.24, -0.2, 0.02][i % 3]! * (1.1 - Math.abs(x) * 0.5);
        const y = 0.72 + Math.sin(i * 2.3) * 0.06 + (i % 3 === 2 ? 0.14 : 0);
        if (i % 2 === 0) tuft(b, 0.27, i % 4 ? LEAF_LIGHT : LEAF, [x, 0.5, -z * 0.6], [1, 0.9, 1]);
        flower(b, [x, y, z], 0.15, colors[i % 6]!, [z * 1.6 + 0.15, 0, Math.sin(i) * 0.2]);
      }
      around(4, (a, i) => tuft(b, 0.16, i % 2 ? LEAF : LEAF_LIGHT, [Math.cos(a) * 0.95, 0.04, Math.sin(a) * 0.46]), 0.7);
    },
  },
  fountain: {
    body(b) {
      b.cylinder(1.32, 1.4, 0.6, STONE_DARK, { at: [0, -0.16, 0] }, 16);
      lathe(b, STONE_LIGHT, [[1.1, 0.1], [1.16, 0.5], [0.92, 0.3]], 16);
      around(12, (a, i) => b.box([0.57, 0.14, 0.33], i % 2 ? CREAM : STONE_LIGHT, { at: [Math.cos(a) * 1.05, 0.55, Math.sin(a) * 1.05], rot: [0, Math.PI / 2 - a, 0] }));
      b.cylinder(0.96, 0.96, 0.02, WATER, { at: [0, 0.42, 0] }, 16);
      // Moedas dos desejos.
      around(5, (a) => b.box([0.1, 0.02, 0.1], GOLD, { at: [Math.cos(a) * 0.7, 0.435, Math.sin(a) * 0.7], rot: [0, a, 0] }, 0), 0.5);
      lathe(b, STONE_LIGHT, [[0.36, 0.3], [0.3, 0.5], [0.15, 0.65], [0.13, 0.95], [0.24, 1.08], [0.6, 1.24], [0.64, 1.34], [0.52, 1.3]], 12);
      b.cylinder(0.56, 0.56, 0.02, WATER, { at: [0, 1.31, 0] }, 12);
      lathe(b, STONE_LIGHT, [[0.14, 1.28], [0.08, 1.45], [0.09, 1.7], [0.3, 1.84], [0.32, 1.91], [0.24, 1.88]], 10);
      b.cylinder(0.27, 0.27, 0.02, WATER, { at: [0, 1.89, 0] }, 10);
      // Quatro peixinhos cospem água no tanque.
      around(4, (a) =>
        b.group({ at: [Math.cos(a) * 0.98, 0.72, Math.sin(a) * 0.98], rot: [0, Math.PI - a, 0.5] }, () => {
          orb(b, 0.19, GOLD, { scale: [1.3, 0.85, 0.75] }, 7, 5);
          b.cone(0.17, 0.28, 0xf2a93b, { at: [-0.3, 0.08, 0], rot: [0, 0, -1.9], scale: [1, 1, 0.5] }, 4);
          for (const s of [-1, 1]) orb(b, 0.055, DARK, { at: [0.13, 0.06, s * 0.11] }, 5, 2);
        }), Math.PI / 4);
    },
    moving: [
      (b) => {
        // Só a água, com a altura contada do tanque.
        const jet = (a: number, from: [number, number], to: [number, number], top: number, radius: number, color: number): void => {
          const at = ([r, y]: readonly [number, number]): Vec3 => [Math.cos(a) * r, y, Math.sin(a) * r];
          tube(b, [at(from), at([(from[0] + to[0]) / 2, top]), at(to)], [radius * 0.7, radius, radius * 0.9], color, 4, 4);
        };
        around(8, (a, i) => jet(a, [0.28, 1.47], [0.52, 0.88], 1.46, 0.045, i % 2 ? 0xd2faf6 : 0x9be8ea));
        around(9, (a, i) => jet(a, [0.58, 0.9], [0.8, 0.02], 0.76, 0.055, i % 2 ? 0xd2faf6 : 0x9be8ea), 0.2);
        around(4, (a) => jet(a, [0.8, 0.4], [0.42, 0.02], 0.46, 0.04, 0xd2faf6), Math.PI / 4);
        tube(b, [[0, 1.45, 0], [0, 1.75, 0], [0, 2.02, 0]], [0.1, 0.07, 0.03], FOAM, 3, 6);
        around(5, (a) => jet(a, [0.02, 1.95], [0.19, 1.5], 1.98, 0.035, 0x9be8ea), 0.4);
        around(9, (a) => orb(b, 0.09, FOAM, { at: [Math.cos(a) * 0.8, 0.02, Math.sin(a) * 0.8], scale: [1.5, 0.5, 1.5] }, 6, 2), 0.2);
      },
      (part, time) => {
        part.position.y = 0.42;
        part.scale.set(1, 1 + Math.sin(time * 5) * 0.025, 1);
        part.rotation.y = Math.sin(time * 1.7) * 0.05;
      },
    ],
  },
  windmill: {
    body(b) {
      b.cylinder(0.98, 1.1, 0.7, STONE, { at: [0, -0.07, 0] }, 14);
      around(12, (a, i) => b.box([0.34, 0.2, 0.14], i % 2 ? STONE_LIGHT : STONE_DARK, { at: [Math.cos(a) * 0.96, 0.16, Math.sin(a) * 0.96], rot: [0, Math.PI / 2 - a, 0] }));
      lathe(b, CREAM, [[0.92, 0.2], [0.84, 0.9], [0.74, 1.8]], 14);
      lathe(b, PALETTE.plaster, [[0.74, 1.8], [0.68, 2.4], [0.63, 2.95]], 14);
      lathe(b, WOOD_DARK, [[0.79, 1.74], [0.82, 1.78], [0.82, 1.88], [0.75, 1.92]], 14);
      // Chapéu em anéis de telha.
      const cap = [[0.8, 2.86], [0.66, 3.2], [0.44, 3.5], [0.12, 3.74]] as const;
      for (let i = 0; i < 3; i++) b.cylinder(cap[i + 1]![0], cap[i]![0] + 0.03, cap[i + 1]![1] - cap[i]![1] + 0.03, i % 2 ? PALETTE.roofDark : PALETTE.roof, { at: [0, (cap[i]![1] + cap[i + 1]![1]) / 2, 0] }, 14);
      orb(b, 0.13, GOLD, { at: [0, 3.82, 0] }, 7, 5);
      // Porta, janelas e floreira.
      b.box([0.56, 0.98, 0.16], WOOD_DARK, { at: [0, 0.68, 0.86], rot: [-0.11, 0, 0] });
      b.box([0.42, 0.84, 0.16], TEAL, { at: [0, 0.64, 0.9], rot: [-0.11, 0, 0] }, 0.03);
      orb(b, 0.045, GOLD, { at: [0.13, 0.64, 0.99] }, 5, 3);
      b.box([0.7, 0.14, 0.34], STONE_LIGHT, { at: [0, 0.1, 1.02] }, 0.04);
      for (const a of [Math.PI / 2, Math.PI, -Math.PI / 2]) {
        b.group({ rot: [0, a, 0] }, () => {
          b.box([0.42, 0.5, 0.1], WOOD_DARK, { at: [0, 1.35, 0.78], rot: [-0.11, 0, 0] }, 0.03);
          b.box([0.3, 0.38, 0.1], PALETTE.glass, { at: [0, 1.35, 0.81], rot: [-0.11, 0, 0] }, 0);
          b.box([0.46, 0.13, 0.17], WOOD, { at: [0, 1.06, 0.88] }, 0);
          for (const x of [-0.14, 0, 0.14]) tuft(b, 0.085, x ? PINK : LEAF_LIGHT, [x, 1.16, 0.89]);
        });
      }
      b.cylinder(0.11, 0.14, 0.5, WOOD_DARK, { at: [0, 3.02, 0.72], rot: [Math.PI / 2, 0, 0] }, 7);
      for (const [x, z] of [[-0.62, 0.82], [0.66, 0.78]] as const) {
        tuft(b, 0.2, LEAF, [x, 0.1, z]);
        flower(b, [x, 0.3, z + 0.05], 0.1, x < 0 ? YELLOW : RED);
      }
    },
    moving: [
      (b) => {
        orb(b, 0.17, GOLD, { scale: [1, 1, 0.7] });
        around(4, (a, i) =>
          b.group({ rot: [0, 0, a] }, () => {
            b.box([0.07, 1.4, 0.06], WOOD_DARK, { at: [0, 0.7, 0] }, 0);
            // Pano de um lado da vara, preso por travessas.
            b.box([0.36, 1.04, 0.025], i % 2 ? CREAM : 0xf3a08c, { at: [0.2, 0.84, 0.01], rot: [0, 0.16, 0] }, 0);
            for (let k = 0; k < 5; k++) b.box([0.42, 0.035, 0.05], WOOD, { at: [0.19, 0.34 + k * 0.25, 0.02], rot: [0, 0.16, 0] }, 0);
            b.box([0.035, 1.04, 0.05], WOOD, { at: [0.38, 0.84, -0.02] }, 0);
          }),
        );
      },
      (part, time) => {
        part.position.set(0, 3.02, 1);
        part.rotation.z = -time * 0.55;
      },
    ],
  },
  bandstand: {
    body(b) {
      const [deck, eave] = [0.42, 2.3];
      const turn = Math.PI / 8;
      const at = (a: number, r: number, y: number): Vec3 => [Math.cos(a) * r, y, Math.sin(a) * r];
      b.cylinder(1.58, 1.66, 0.8, STONE_LIGHT, { at: [0, -0.05, 0], rot: [0, turn, 0] }, 8);
      b.cylinder(1.63, 1.63, 0.09, WOOD_DARK, { at: [0, deck - 0.05, 0], rot: [0, turn, 0] }, 8);
      b.cylinder(1.54, 1.54, 0.1, WOOD_LIGHT, { at: [0, deck - 0.02, 0], rot: [0, turn, 0] }, 8);
      // Escadinha na frente, por onde não há grade.
      b.box([0.8, 0.3, 0.3], CREAM, { at: [0, 0.12, 1.5] }, 0.03);
      b.box([0.8, 0.16, 0.26], CREAM, { at: [0, 0.02, 1.6] }, 0.03);
      around(8, (a) => {
        b.cylinder(0.065, 0.075, eave - deck, WHITE, { at: at(a, 1.42, (eave + deck) / 2) }, 6);
        b.cylinder(0.12, 0.07, 0.14, GOLD, { at: at(a, 1.42, eave - 0.12) }, 6);
      }, turn);
      around(8, (a, i) => {
        const span = 1.05;
        b.group({ at: at(a, 1.31, 0), rot: [0, Math.PI / 2 - a, 0] }, () => {
          b.box([span + 0.08, 0.16, 0.06], WHITE, { at: [0, eave - 0.06, 0] }, 0);
          // Bandeirinhas em cada vão, em cima.
          for (const x of [-0.36, -0.12, 0.12, 0.36]) b.cone(0.12, 0.2, [RED, YELLOW, TEAL, PINK][(i * 4 + Math.round(x * 4 + 2)) % 4]!, { at: [x, eave - 0.24, 0.02], rot: [Math.PI, 0, 0], scale: [1, 1, 0.2] }, 4);
          if (i === 2) return;
          b.box([span, 0.07, 0.08], WOOD_LIGHT, { at: [0, deck + 0.5, 0] }, 0);
          b.box([span, 0.05, 0.05], WHITE, { at: [0, deck + 0.12, 0] }, 0);
          for (const x of [-0.36, -0.12, 0.12, 0.36]) b.box([0.05, 0.4, 0.05], WHITE, { at: [x, deck + 0.3, 0] }, 0);
        });
      });
      // Telhado em gomos, com lanternim e ponta dourada.
      b.group({ rot: [0, turn, 0] }, () => {
        gores(b, [[0.33, 3.06], [0.95, 2.78], [1.45, 2.5], [1.86, 2.24], [1.86, 2.14]], 16, [TEAL, CREAM]);
        b.cylinder(0.32, 0.36, 0.3, WHITE, { at: [0, 3.1, 0] }, 8);
        gores(b, [[0, 3.66], [0.26, 3.44], [0.5, 3.22]], 8, [TEAL, 0x277f7a]);
      });
      b.cylinder(0.03, 0.05, 0.3, GOLD, { at: [0, 3.76, 0] }, 5);
      orb(b, 0.11, GOLD, { at: [0, 3.95, 0] }, 7, 5);
      lantern(b, [0, 1.9, 0]);
      // Os instrumentos esperam a banda.
      b.cylinder(0.27, 0.27, 0.32, RED, { at: [-0.5, deck + 0.3, 0.5], rot: [Math.PI / 2 - 0.25, 0, 0] }, 12);
      b.cylinder(0.25, 0.25, 0.35, CREAM, { at: [-0.5, deck + 0.3, 0.5], rot: [Math.PI / 2 - 0.25, 0, 0] }, 12);
      b.group({ at: [0.55, deck + 0.32, 0.45], rot: [-0.25, -0.2, 0.2] }, () => {
        orb(b, 0.2, WOOD, { scale: [1, 1, 0.4] });
        orb(b, 0.15, WOOD_LIGHT, { at: [0, 0.25, 0], scale: [1, 1, 0.45] });
        b.box([0.07, 0.6, 0.06], WOOD_DARK, { at: [0, 0.62, 0] }, 0);
      });
      for (const [x, z] of [[-0.61, 1.5], [0.61, 1.5]] as const) {
        tuft(b, 0.17, LEAF, [x, 0.12, z]);
        flower(b, [x, 0.28, z + 0.03], 0.12, PINK);
      }
    },
  },
  mermaid: {
    body(b) {
      const scales = 0x3fb8ac;
      lathe(b, STONE_DARK, [[1.06, -0.45], [1.02, 0.14], [0.8, 0.18]], 16);
      lathe(b, STONE_LIGHT, [[0.86, 0.1], [0.82, 0.58], [0.92, 0.64], [0.92, 0.74], [0, 0.76]], 16);
      b.box([0.5, 0.2, 0.06], GOLD, { at: [0, 0.38, 0.84], rot: [-0.08, 0, 0] }, 0);
      b.group({ at: [0, 0.34, 0] }, () => {
      // Pedra no meio da espuma.
      around(11, (a, i) => tuft(b, i % 2 ? 0.17 : 0.13, i % 2 ? WATER : FOAM, [Math.cos(a) * 0.7, 0.44, Math.sin(a) * 0.7], [1.2, 0.8, 1.2]));
      b.blob(0.52, STONE_DARK, { at: [-0.05, 0.62, -0.08], scale: [1.05, 0.85, 0.95] }, 0.16, 1);
      b.blob(0.3, STONE, { at: [-0.42, 0.6, 0.18] }, 0.16, 1);
      // Cauda: sai do quadril, desce pela frente da pedra e levanta a ponta.
      const tail: Vec3[] = [[-0.05, 1.16, 0], [0, 1.08, 0.3], [0.18, 0.86, 0.52], [0.46, 0.66, 0.5], [0.66, 0.74, 0.3], [0.72, 1.02, 0.18]];
      tube(b, tail, [0.23, 0.25, 0.22, 0.17, 0.11, 0.06], scales, 12, 9);
      for (const s of [-1, 1]) orb(b, 0.24, 0x7fdccb, { at: [0.72 + s * 0.17, 1.2, 0.16], rot: [0.15, 0, -s * 0.7], scale: [0.5, 1.05, 0.2] }, 7, 4);
      // Escamas mais claras, em fileiras.
      const curve = new CatmullRomCurve3(tail.map((p) => new Vector3(...p)));
      for (let i = 0; i < 6; i++) {
        const p = curve.getPointAt(0.16 + i * 0.12);
        const r = 0.235 - i * 0.022;
        for (const k of i % 2 ? [-0.45, 0.45] : [-0.9, 0, 0.9]) {
          const [side, up] = [Math.sin(k) * r, Math.cos(k) * r];
          orb(b, 0.062, 0x8fe3d2, { at: [p.x + side * 0.8, p.y + up * 0.66, p.z + up * 0.72], scale: [1, 0.8, 1] }, 5, 3);
        }
      }
      // Corpete de escamas até o pescoço, com a concha no peito e cinto de pérolas.
      tube(b, [[-0.05, 1.08, 0], [-0.06, 1.32, -0.02], [-0.05, 1.55, 0], [-0.05, 1.7, 0]], [0.22, 0.19, 0.2, 0.08], 0x2f9c95, 6, 9);
      around(9, (a) => orb(b, 0.04, WHITE, { at: [-0.05 + Math.cos(a) * 0.22, 1.25, Math.sin(a) * 0.22] }, 5, 3));
      b.cylinder(0.08, 0.02, 0.1, CORAL, { at: [-0.05, 1.5, 0.2], rot: [0.1, 0, 0], scale: [1, 1, 0.5] }, 6);
      b.cylinder(0.07, 0.08, 0.14, SKIN, { at: [-0.05, 1.74, 0] }, 7);
      orb(b, 0.23, SKIN, { at: [-0.05, 1.96, 0.02] }, 11, 8);
      for (const x of [-0.13, 0.03]) orb(b, 0.032, DARK, { at: [x, 1.96, 0.235] }, 6, 4);
      for (const x of [-0.18, 0.08]) orb(b, 0.035, PINK, { at: [x, 1.9, 0.205], scale: [1.2, 0.7, 0.5] }, 5, 3);
      b.box([0.07, 0.018, 0.02], 0xb5553f, { at: [-0.05, 1.885, 0.243] }, 0);
      // Cabelo comprido, jogado para trás e por cima do ombro.
      orb(b, 0.265, CORAL, { at: [-0.05, 2.02, -0.055], scale: [1, 0.95, 0.95] }, 10, 7);
      tube(b, [[-0.05, 2.05, -0.14], [-0.1, 1.75, -0.24], [-0.02, 1.4, -0.27], [-0.14, 1.02, -0.3]], [0.2, 0.24, 0.2, 0.05], CORAL, 7, 7);
      tube(b, [[-0.24, 2.05, 0.02], [-0.31, 1.8, 0.05], [-0.25, 1.52, 0.17], [-0.29, 1.28, 0.16]], [0.08, 0.1, 0.09, 0.03], CORAL, 6, 5);
      // Estrela-do-mar no cabelo.
      around(5, (a) => b.cone(0.045, 0.12, YELLOW, { at: [0.12 + Math.cos(a) * 0.05, 2.14 + Math.sin(a) * 0.05, 0.13], rot: [0, 0, a - Math.PI / 2], scale: [1, 1, 0.5] }, 4), Math.PI / 2);
      // Um braço apoiado na pedra; o outro ergue a concha com a pérola.
      tube(b, [[-0.22, 1.58, 0], [-0.42, 1.36, 0.02], [-0.44, 1.06, 0.12]], [0.075, 0.06, 0.05], SKIN, 5, 6);
      tube(b, [[0.12, 1.58, 0], [0.34, 1.62, 0.06], [0.46, 1.92, 0.08]], [0.075, 0.06, 0.05], SKIN, 5, 6);
      for (const x of [-0.23, 0.13]) orb(b, 0.1, 0x2f9c95, { at: [x, 1.58, 0] }, 7, 4);
      b.group({ at: [0.47, 2.02, 0.08], rot: [0.15, 0, -0.12] }, () => {
        for (let i = -2; i <= 2; i++) {
          const a = i * 0.42;
          b.cone(0.085, 0.36, i % 2 ? PINK : 0xffc2cd, { at: [Math.sin(a) * 0.18, 0.02 + Math.cos(a) * 0.18, -0.06], rot: [0, 0, Math.PI - a], scale: [1, 1, 0.55] }, 5);
        }
        orb(b, 0.17, PINK, { at: [0, -0.02, 0.02], rot: [0.5, 0, 0], scale: [1.35, 0.35, 0.9] }, 8, 4);
        orb(b, 0.09, WHITE, { at: [0, 0.07, 0.07] }, 7, 5);
      });
      });
    },
  },
  carousel: {
    body(b) {
      b.cylinder(1.72, 1.8, 0.7, STONE_LIGHT, { at: [0, -0.17, 0] }, 20);
      b.cylinder(1.64, 1.68, 0.1, TEAL, { at: [0, 0.2, 0] }, 20);
      around(12, (a) => orb(b, 0.07, LAMP, { at: [Math.cos(a) * 1.7, 0.21, Math.sin(a) * 1.7] }, 5, 2));
    },
    moving: [
      (b) => {
        b.cylinder(1.56, 1.6, 0.1, WOOD_LIGHT, { at: [0, 0.05, 0] }, 20);
        around(8, (a, i) => b.add(new CylinderGeometry(0.36, 0.42, 1.9, 1, 1, true, a, TAU / 8), i % 2 ? CREAM : CORAL, { at: [0, 1.02, 0] }));
        b.cylinder(0.5, 0.42, 0.14, GOLD, { at: [0, 1.92, 0] }, 8);
        around(6, (a, i) => {
          b.cylinder(0.03, 0.03, 1.95, GOLD, { at: [Math.cos(a) * 1.12, 1.05, Math.sin(a) * 1.12] }, 5);
          b.group({ at: [Math.cos(a) * 1.12, i % 2 ? 0.8 : 0.96, Math.sin(a) * 1.12], rot: [0, -a - Math.PI / 2, 0], scale: [1.1, 1.1, 1.1] }, () => {
            if (i % 2) carouselFish(b, [YELLOW, CORAL, PALETTE.blue][(i - 1) / 2]!);
            else seahorse(b, [PINK, 0x9b7fd1, 0x54bfae][i / 2]!);
          });
        });
        // Toldo listrado, com barrado e luzinhas na beira.
        gores(b, [[0, 2.98], [0.55, 2.72], [1.15, 2.38], [1.76, 2.06]], 16, [RED, CREAM]);
        gores(b, [[1.77, 2.12], [1.77, 1.88]], 16, [CREAM, RED]);
        around(16, (a) => orb(b, 0.065, GOLD, { at: [Math.cos(a) * 1.77, 1.86, Math.sin(a) * 1.77] }, 5, 2));
        // Peixinho dourado no topo.
        b.cylinder(0.03, 0.04, 0.3, GOLD, { at: [0, 3.06, 0] }, 5);
        orb(b, 0.17, GOLD, { at: [0.03, 3.3, 0], scale: [1.35, 0.8, 0.55] });
        b.cone(0.13, 0.22, GOLD, { at: [-0.24, 3.3, 0], rot: [0, 0, -Math.PI / 2], scale: [1, 1, 0.4] }, 4);
      },
      (part, time) => {
        part.position.y = 0.24;
        part.rotation.y = time * 0.28;
      },
    ],
  },
  whale: {
    body(b) {
      // Canteiro de terra e flores por baixo.
      b.cylinder(1, 1.08, 0.5, SOIL, { at: [0, -0.15, 0], scale: [1.62, 1, 0.98] }, 14);
      around(11, (a, i) => orb(b, 0.13, [PINK, YELLOW, WHITE][i % 3]!, { at: [Math.cos(a) * 1.52, 0.14, Math.sin(a) * 0.92], scale: [1, 0.6, 1] }, 5, 3), 0.2);
      // Da cabeça redonda à cauda erguida, uma forma só.
      tube(b, WHALE.spine, WHALE.radii, WHALE.dark, 15, 12);
      tube(b, WHALE.spine.slice(0, 6).map(([x, y, z]) => [x * 1.02, y - 0.2, z]), [0.01, 0.46, 0.63, 0.71, 0.74, 0.72, 0.66, 0.56, 0.42, 0.2], WHALE.light, 9, 11);
      // Folhinhas nas costas, em duas cores.
      for (let i = 0; i < 25; i++) {
        const [t, angle] = [0.17 + ((i * 0.7549) % 1) * 0.6, 0.75 + ((i * 0.5698) % 1) * 1.64];
        tuft(b, 0.13, i % 3 ? 0x78c257 : 0x3f8f45, whaleSkin(t, angle), [1.3, 0.5, 1.2]);
      }
      b.group({ at: [-1.62, 1.86, 0], rot: [0, 0.75, 0] }, () => {
        for (const s of [-1, 1]) puff(b, 0.42, LEAF, [-0.06, 0.12, s * 0.38], [0.5, 0.42, 1.15]);
      });
      for (const s of [-1, 1]) {
        orb(b, 0.32, LEAF, { at: [0.3, 0.4, s * 0.86], rot: [s * 0.5, s * 0.35, 0], scale: [0.75, 0.3, 1] }, 7, 4);
        // Sorriso de florzinhas brancas.
        for (let k = 0; k < 6; k++) tuft(b, 0.055, WHITE, whaleSkin(0.09 + k * 0.036, s > 0 ? k * k * 0.012 - 0.12 : Math.PI + 0.12 - k * k * 0.012));
      }
      const [x, y, z] = whaleSkin(0.22, 0.42);
      eyes(b, [x, y, z - 0.03], 0.14, 7, 5);
    },
    moving: [
      (b) => {
        // Jato de flores brancas saindo do respiro.
        for (let k = 0; k < 4; k++) tuft(b, 0.17 - k * 0.01, k % 2 ? 0xd9f3f7 : WHITE, [0, 0.05 + k * 0.23, 0]);
        around(6, (a, i) => {
          for (let k = 1; k < 4; k++) {
            const y = 0.88 + Math.sin(k * 0.95) * 0.24 - k * k * 0.055;
            tuft(b, 0.165 - k * 0.012, (i + k) % 3 ? WHITE : 0xcdeef5, [Math.cos(a) * k * 0.21, y, Math.sin(a) * k * 0.21], [1, 0.8, 1]);
          }
        });
      },
      (part, time) => {
        part.position.set(0.55, 1.62, 0);
        const breath = Math.sin(time * 1.6) * 0.05;
        part.scale.set(1 - breath * 0.5, 1 + breath, 1 - breath * 0.5);
        part.rotation.z = Math.sin(time * 0.9) * 0.04;
      },
    ],
  },
};

export interface DecorationModel {
  body: BufferGeometry;
  moving?: { geometry: BufferGeometry; pose: DecorationPose };
}

const geometryOf = (draw: Draw): BufferGeometry => {
  const b = new ShapeBuilder();
  draw(b);
  return b.build().geometry;
};

/** O modelo de um tipo; undefined se o id não existe. */
export function decorationModel(id: string): DecorationModel | undefined {
  if (!Object.hasOwn(MODELS, id)) return undefined;
  const { body, moving } = MODELS[id as DecorationId];
  return { body: geometryOf(body), ...(moving && { moving: { geometry: geometryOf(moving[0]), pose: moving[1] } }) };
}
