import { CircleGeometry, CylinderGeometry, PlaneGeometry, TorusGeometry } from 'three';
import { PALETTE } from '../config/palette';
import type { DecorationId } from '../data/decorations';
import type { PartOptions, ShapeBuilder, Vec3 } from '../render/ShapeBuilder';
import { GOLD, facets } from './buildingParts';
import { leaf } from './cropModels';
import type { DecorationPose } from './decorationModels';
import { TAU, around, flower, lathe, orb, puff, tube, tuft } from './decorationParts';

type Draw = (b: ShapeBuilder) => void;
export type KeepsakeId = Extract<DecorationId, 'fairstall' | 'clayoven' | 'minilight' | 'crateboat' | 'windowbench' | 'shadetree' | 'porchset'>;

const DARK = 0x2d2019;
const LAMP = 0xffd877;
const STONE_LIGHT = 0xcfcabd;
const CLAY = 0xdb8f60;
const CLAY_DARK = 0xb9683f;
const BREAD = 0xe0a050;
const ORANGE = 0xff9a35;
const ROSE = 0xe8697d;
const PAPER = 0xfdf0cf;
const {
  red: RED, cream: CREAM, white: WHITE, teal: TEAL, blue: BLUE, yellow: YELLOW, pink: PINK, iron: IRON, rope: ROPE, fish: FISH,
  wood: WOOD, woodLight: WOOD_LIGHT, woodDark: WOOD_DARK, leaf: LEAF, leafLight: LEAF_LIGHT, stone: STONE, stoneDark: STONE_DARK,
} = PALETTE;
const { shallow: WATER, foam: FOAM } = PALETTE.water;

/** Peixinho deitado, com a cabeça em +x. */
function smallFish(b: ShapeBuilder, size: number, color: number, o: PartOptions): void {
  b.group({ ...o, scale: [size, size, size] }, () => {
    orb(b, 0.5, color, { scale: [1.15, 0.5, 0.42] }, 7, 4);
    b.cone(0.3, 0.42, color, { at: [-0.68, 0, 0], rot: [0, 0, -Math.PI / 2], scale: [1, 1, 0.35] }, 4);
    for (const s of [-1, 1]) orb(b, 0.07, DARK, { at: [0.36, 0.06, s * 0.14] }, 4, 2);
  });
}

/** Estrela de cinco pontas, com relevo dos dois lados. */
function star(b: ShapeBuilder, radius: number, color: number, o: PartOptions): void {
  const at = (i: number): Vec3 => {
    const [a, r] = [Math.PI / 2 + (i / 10) * TAU, i % 2 ? radius * 0.5 : radius];
    return [Math.cos(a) * r, Math.sin(a) * r, 0];
  };
  const tips = Array.from({ length: 10 }, (_, i) => i);
  facets(b, color, tips.map((i) => [[0, 0, radius * 0.22], at(i), at(i + 1)]), o);
  facets(b, color, tips.map((i) => [[0, 0, -radius * 0.22], at(i + 1), at(i)]), o);
}

const TRAY = { width: 0.6, height: 0.2, depth: 0.56 };

/** Caixote de feira inclinado para o freguês, com gelo e três peixes. */
function fishTray(b: ShapeBuilder, o: PartOptions, colors: readonly number[], wood: number): void {
  const { width: w, height: h, depth: d } = TRAY;
  b.group(o, () => {
    for (const s of [-1, 1]) {
      b.box([w, h, 0.05], wood, { at: [0, 0, (s * d) / 2] }, 0);
      b.box([0.05, h, d], wood, { at: [(s * w) / 2, 0, 0] }, 0);
    }
    b.box([w, 0.05, d], WOOD_DARK, { at: [0, -0.08, 0] }, 0);
    for (let i = 0; i < 8; i++) tuft(b, 0.12, i % 3 ? WHITE : 0xd6f0f7, [((i % 4) - 1.5) * 0.14, 0.03, i < 4 ? -0.15 : 0.15], [1, 0.75, 1]);
    colors.forEach((color, i) => smallFish(b, 0.34, color, { at: [0.02 - (i % 2) * 0.03, 0.14, (i - 1) * 0.17], rot: [-0.5, 0, 0.05] }));
  });
}

/** Chave com a argola em cima, pendurada da origem. */
function hangingKey(b: ShapeBuilder, x: number, drop: number, size: number, color: number): void {
  b.box([0.015, drop, 0.015], ROPE, { at: [x, -drop / 2, 0] }, 0);
  b.group({ at: [x, -drop, 0], scale: [size, size, size] }, () => {
    b.add(new TorusGeometry(0.08, 0.027, 4, 8), color, { at: [0, -0.07, 0] });
    b.box([0.045, 0.24, 0.045], color, { at: [0, -0.26, 0] }, 0);
    for (const y of [-0.3, -0.37]) b.box([0.1, 0.035, 0.035], color, { at: [0.05, y, 0] }, 0);
  });
}

/** Mala com cintas, cantoneiras e alça, apoiada em y = 0. */
function suitcase(b: ShapeBuilder, [w, h, d]: Vec3, color: number, trim: number): void {
  b.box([w, h, d], color, { at: [0, h / 2, 0] }, 0.07);
  b.box([w + 0.015, 0.03, d + 0.015], trim, { at: [0, h * 0.56, 0] }, 0);
  for (const x of [-w * 0.3, w * 0.3]) {
    b.box([0.07, h + 0.02, d + 0.02], trim, { at: [x, h / 2, 0] }, 0);
    b.box([0.09, 0.07, 0.03], GOLD, { at: [x, h * 0.56, d / 2 + 0.02] }, 0);
  }
  b.add(new TorusGeometry(0.09, 0.024, 4, 6, Math.PI), WOOD_DARK, { at: [0, h * 0.6, d / 2 + 0.02], rot: [0.5, 0, 0], scale: [1.15, 1, 1] });
}

const CHAIR = { x: 0.6, z: -0.06, turn: -0.22 };
/** Perfil do pano da cadeira de praia: [altura, profundidade], do encosto até os joelhos. */
const SLING = [[1.3, -0.5], [1.02, -0.36], [0.72, -0.2], [0.5, -0.02], [0.44, 0.16], [0.5, 0.34], [0.6, 0.48]] as const;

/** Onde a gaivota pousa: em cima do travessão da cadeira. */
const GULL: Vec3 = [0.73, 1.72, -0.55];

/** Lembranças dos moradores: cada uma fecha a história de quem deu. */
export const KEEPSAKE_DECORATIONS: Record<KeepsakeId, { body: Draw; moving?: [Draw, DecorationPose] }> = {
  fairstall: {
    body(b) {
      for (const x of [-0.94, 0.94]) {
        b.box([0.1, 2.2, 0.1], WHITE, { at: [x, 0.95, 0.42] }, 0);
        b.box([0.1, 2.6, 0.1], WHITE, { at: [x, 1.1, -0.42] }, 0);
        b.box([0.07, 0.62, 0.8], WOOD, { at: [x * 0.98, 0.36, 0] }, 0);
      }
      for (let i = 0; i < 7; i++) b.box([0.255, 0.86, 0.07], i % 2 ? WOOD : WOOD_LIGHT, { at: [(i - 3) * 0.262, 0.28, 0.4] }, 0);
      b.box([2.08, 0.09, 1.02], WOOD_DARK, { at: [0, 0.76, 0] }, 0.03);
      // Toalha de bico na beira do balcão.
      for (let i = 0; i < 8; i++) b.cone(0.17, 0.2, i % 2 ? CREAM : ROSE, { at: [(i - 3.5) * 0.25, 0.63, 0.51], rot: [Math.PI, 0, 0], scale: [1, 1, 0.12] }, 4);
      b.box([2.06, 0.05, 0.05], ROSE, { at: [0, 0.75, 0.51] }, 0);
      fishTray(b, { at: [-0.62, 0.98, 0.14], rot: [0.32, 0, 0] }, [0xf08a72, FISH, YELLOW], WOOD_LIGHT);
      fishTray(b, { at: [0.36, 0.24, 0.6], rot: [0.6, -0.12, 0], scale: [0.95, 0.95, 0.85] }, [FISH, 0x7fa9d0, FISH], TEAL);
      // Pé da balança; os pratos são a parte que se mexe.
      b.cylinder(0.09, 0.15, 0.07, IRON, { at: [0.62, 0.84, 0.06] }, 8);
      b.cylinder(0.028, 0.035, 0.5, GOLD, { at: [0.62, 1.1, 0.06] }, 6);
      orb(b, 0.055, GOLD, { at: [0.62, 1.38, 0.06] }, 6, 4);
      // O caderno azul, aberto na página nova.
      b.group({ at: [0.02, 0.91, 0.2], rot: [0.42, 0.08, 0] }, () => {
        b.box([0.56, 0.025, 0.36], BLUE, {}, 0);
        for (const s of [-1, 1]) {
          b.box([0.25, 0.03, 0.31], WHITE, { at: [s * 0.13, 0.03, 0], rot: [0, 0, s * 0.12] }, 0);
          for (let i = 0; i < 3; i++) if (s < 0 || !i) b.box([0.16, 0.012, 0.02], 0x7f93a8, { at: [s * 0.13, 0.055, -0.09 + i * 0.08], rot: [0, 0, s * 0.12] }, 0);
        }
        b.cylinder(0.016, 0.016, 0.26, RED, { at: [0.16, 0.075, 0.07], rot: [Math.PI / 2, 0, -0.7] }, 5);
      });
      // Toldo que cai em curva, com a beira em bicos redondos.
      const [stripes, fall] = [9, [[2.52, -0.6], [2.42, -0.2], [2.25, 0.2], [2, 0.58]] as const];
      for (let i = 0; i < stripes; i++) {
        const [x0, x1] = [((i / stripes) * 2 - 1) * 1.2, (((i + 1) / stripes) * 2 - 1) * 1.2];
        const color = i % 2 ? CREAM : ROSE;
        for (const lift of [0, -0.05]) {
          facets(b, color, fall.slice(1).map(([y1, z1], k) => {
            const [y0, z0] = fall[k]!;
            return [[x0, y0 + lift, z0], [x0, y1 + lift, z1], [x1, y1 + lift, z1], [x1, y0 + lift, z0]];
          }));
        }
        b.box([x1 - x0, 0.14, 0.04], color, { at: [(x0 + x1) / 2, 1.95, 0.59] }, 0);
        b.add(new CircleGeometry(0.133, 7, Math.PI, Math.PI), color, { at: [(x0 + x1) / 2, 1.885, 0.61] });
      }
      b.cylinder(0.05, 0.05, 2.5, WHITE, { at: [0, 2.52, -0.6], rot: [0, 0, Math.PI / 2] }, 6);
      for (const s of [-1, 1]) orb(b, 0.08, GOLD, { at: [s * 1.27, 2.52, -0.6] }, 6, 4);
      // O balde de sardinha que fez a mala ser desfeita.
      b.cylinder(0.19, 0.14, 0.34, BLUE, { at: [-0.66, 0.15, 0.68] }, 10);
      b.cylinder(0.2, 0.2, 0.05, 0x7fb0e0, { at: [-0.66, 0.31, 0.68] }, 10);
      for (const [x, z, lean] of [[-0.73, 0.65, 0.25], [-0.6, 0.64, -0.3], [-0.66, 0.74, 0]] as const) smallFish(b, 0.26, FISH, { at: [x, 0.4, z], rot: [0, 0, Math.PI / 2 + lean] });
      tuft(b, 0.15, LEAF, [0.93, 0.05, 0.52]);
      flower(b, [0.91, 0.19, 0.56], 0.09, PINK);
    },
    moving: [
      (b) => {
        b.box([0.62, 0.035, 0.035], GOLD, {}, 0);
        for (const s of [-1, 1]) {
          const x = s * 0.29;
          for (const dx of [-0.1, 0.1]) b.box([0.012, 0.3, 0.012], GOLD, { at: [x + dx / 2, -0.15, 0], rot: [0, 0, dx * 3.2] }, 0);
          lathe(b, GOLD, [[0.05, -0.34], [0.14, -0.31], [0.17, -0.27]], 9, { at: [x, 0, 0] });
          b.cylinder(0.145, 0.145, 0.01, 0xffe39a, { at: [x, -0.29, 0] }, 9);
        }
        smallFish(b, 0.25, 0xf08a72, { at: [-0.28, -0.23, 0], rot: [-0.4, 0.3, 0] });
        for (const x of [0.25, 0.33]) b.cylinder(0.035, 0.04, 0.09, IRON, { at: [x, -0.24, 0] }, 6);
      },
      (part, time) => {
        part.position.set(0.62, 1.32, 0.11);
        part.rotation.z = Math.sin(time * 1.3) * 0.11 + Math.sin(time * 0.5) * 0.05;
      },
    ],
  },
  clayoven: {
    body(b) {
      b.group({ at: [-0.02, 0, -0.24] }, () => {
        b.cylinder(0.82, 0.88, 0.7, STONE_DARK, { at: [0, 0.07, 0] }, 16);
        around(12, (a, i) => b.box([0.4, 0.2, 0.14], i % 3 ? STONE : STONE_LIGHT, { at: [Math.cos(a) * 0.82, 0.12, Math.sin(a) * 0.82], rot: [0, Math.PI / 2 - a, 0] }, 0));
        around(12, (a, i) => b.box([0.4, 0.17, 0.14], i % 2 ? STONE_LIGHT : STONE, { at: [Math.cos(a) * 0.8, 0.33, Math.sin(a) * 0.8], rot: [0, Math.PI / 2 - a, 0] }, 0), TAU / 24);
        b.cylinder(0.93, 0.93, 0.09, CREAM, { at: [0, 0.46, 0] }, 18);
        lathe(b, CLAY, [[0.8, 0.5], [0.84, 0.72], [0.79, 0.98], [0.64, 1.24], [0.42, 1.42], [0.17, 1.51]], 18);
        // Remendos de barro e uma fileira de azulejos.
        for (const [a, y, r] of [[2.4, 0.98, 0.74], [0.35, 1.12, 0.67], [1.05, 1.3, 0.52]] as const) orb(b, 0.12, 0xe8a878, { at: [Math.cos(a) * r, y, Math.sin(a) * r], scale: [1, 0.7, 1] }, 6, 4);
        around(18, (a, i) => b.box([0.13, 0.13, 0.04], i % 2 ? BLUE : YELLOW, { at: [Math.cos(a) * 0.835, 0.6, Math.sin(a) * 0.835], rot: [0, Math.PI / 2 - a, Math.PI / 4] }, 0), 0.1);
        b.cylinder(0.13, 0.17, 0.42, CLAY_DARK, { at: [0, 1.64, -0.08] }, 10);
        b.cylinder(0.2, 0.18, 0.09, CLAY, { at: [0, 1.86, -0.08] }, 10);
        // Boca em arco de tijolo, com a brasa lá dentro.
        b.cylinder(0.37, 0.37, 0.5, DARK, { at: [0, 0.6, 0.6], rot: [Math.PI / 2, 0, 0] }, 16);
        b.cylinder(0.3, 0.3, 0.02, 0xc9481f, { at: [0, 0.6, 0.85], rot: [Math.PI / 2, 0, 0] }, 14);
        for (let i = 0; i < 7; i++) {
          const a = ((i + 0.5) / 7) * Math.PI;
          b.box([0.2, 0.15, 0.24], i % 2 ? CLAY_DARK : 0xcb7a4e, { at: [Math.cos(a) * 0.42, 0.58 + Math.sin(a) * 0.42, 0.8], rot: [0, 0, a + Math.PI / 2] }, 0);
        }
        b.box([1.02, 0.1, 0.42], STONE_LIGHT, { at: [0, 0.5, 0.95] }, 0.03);
        for (const [x, turn] of [[-0.09, 0.5], [0.09, -0.4]] as const) b.cylinder(0.045, 0.045, 0.4, WOOD_DARK, { at: [x, 0.59, 0.9], rot: [0, turn, Math.PI / 2] }, 6);
        // Pão recém saído.
        orb(b, 0.13, BREAD, { at: [0.36, 0.6, 1.04], scale: [1.1, 0.65, 0.9] }, 8, 5);
        for (const x of [-0.05, 0.05]) b.box([0.02, 0.03, 0.15], CREAM, { at: [0.36 + x, 0.675, 1.04], rot: [0, 0.4, 0] }, 0);
      });
      // Lenha empilhada, com a ponta cortada para a frente.
      for (const [x, y] of [[-0.9, 0.09], [-0.7, 0.09], [-0.5, 0.09], [-0.8, 0.26], [-0.6, 0.26], [-0.7, 0.43]] as const) {
        b.cylinder(0.1, 0.1, 0.42, x === -0.7 ? WOOD : WOOD_DARK, { at: [x, y, 0.52], rot: [Math.PI / 2, 0, 0] }, 7);
        b.add(new CircleGeometry(0.078, 7), 0xefc48c, { at: [x, y, 0.735] });
      }
      // Pá de pão encostada no forno.
      b.group({ at: [0.72, 0, 0.72], rot: [-0.3, 0, -0.1] }, () => {
        b.cylinder(0.03, 0.03, 1.1, WOOD_LIGHT, { at: [0, 0.55, 0] }, 6);
        b.box([0.4, 0.42, 0.04], WOOD_LIGHT, { at: [0, 1.22, 0] }, 0.02);
        b.cylinder(0.2, 0.2, 0.04, WOOD_LIGHT, { at: [0, 1.42, 0], rot: [Math.PI / 2, 0, 0] }, 12);
      });
      // O chapéu grande demais, pendurado no mancebo.
      const [px, pz] = [0.86, -0.5];
      b.cylinder(0.045, 0.06, 2.2, WOOD_DARK, { at: [px, 0.9, pz] }, 7);
      b.group({ at: [px, 2, pz], rot: [0.16, 0, -0.2] }, () => {
        b.cylinder(0.3, 0.27, 0.32, WHITE, { at: [0, 0, 0] }, 14);
        b.cylinder(0.285, 0.28, 0.07, ROSE, { at: [0, -0.12, 0] }, 14);
        puff(b, 0.3, WHITE, [0, 0.34, 0], [1.1, 0.75, 1.1]);
        around(5, (a) => orb(b, 0.21, WHITE, { at: [Math.cos(a) * 0.24, 0.27, Math.sin(a) * 0.24] }, 7, 5));
      });
    },
    moving: [
      (b) => {
        for (const [x, z, r, h, color] of [
          [0, 0, 0.15, 0.46, 0xf2602a], [-0.14, 0.02, 0.1, 0.3, 0xf2602a], [0.14, 0.02, 0.1, 0.33, 0xf2602a],
          [0, 0.07, 0.105, 0.33, ORANGE], [-0.1, 0.08, 0.07, 0.21, ORANGE], [0.11, 0.08, 0.07, 0.2, ORANGE], [0.01, 0.12, 0.06, 0.21, 0xffe07a],
        ] as const) {
          b.cone(r, h * 0.75, color, { at: [x, h * 0.6, z] }, 6);
          orb(b, r, color, { at: [x, h * 0.24, z], scale: [1, 0.8, 1] }, 6, 3);
        }
      },
      (part, time) => {
        part.position.set(-0.02, 0.56, 0.66);
        const flick = Math.sin(time * 9) * 0.09 + Math.sin(time * 5.3) * 0.08;
        part.scale.set(1 - flick * 0.4, 0.9 + flick, 1);
        part.rotation.z = Math.sin(time * 6.1) * 0.06;
      },
    ],
  },
  minilight: {
    body(b) {
      // Maquete redonda: mar, pedras e os três barcos que voltaram.
      b.cylinder(0.98, 1, 0.5, WOOD, { at: [0, -0.02, 0] }, 20);
      for (const y of [0.05, 0.15]) b.add(new TorusGeometry(0.985, 0.05, 3, 20), ROPE, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0] });
      b.add(new CircleGeometry(0.92, 20), 0x3fb3c4, { at: [0, 0.24, 0], rot: [-Math.PI / 2, 0, 0] });
      b.add(new CircleGeometry(0.72, 16), WATER, { at: [0, 0.255, 0], rot: [-Math.PI / 2, 0, 0] });
      around(8, (a, i) => tuft(b, i % 2 ? 0.12 : 0.09, FOAM, [Math.cos(a) * 0.68, 0.25, Math.sin(a) * 0.68], [1.4, 0.35, 1.2]), 0.2);
      around(6, (a, i) => b.blob(i % 2 ? 0.27 : 0.23, i % 3 ? STONE : STONE_DARK, { at: [Math.cos(a) * 0.5, 0.29, Math.sin(a) * 0.5], rot: [0, i, 0], scale: [1.1, 0.85, 1] }, 0.16, 1), 0.5);
      around(3, (a, i) =>
        b.group({ at: [Math.cos(a) * 0.8, 0.27, Math.sin(a) * 0.8], rot: [0, -a - 1.2, 0] }, () => {
          const color = [RED, YELLOW, BLUE][i]!;
          b.box([0.14, 0.07, 0.09], color, { at: [0, 0.03, 0] }, 0);
          b.cone(0.06, 0.08, color, { at: [0.105, 0.03, 0], rot: [0, 0, -Math.PI / 2], scale: [0.6, 1, 0.75] }, 4);
          b.cylinder(0.008, 0.008, 0.22, WOOD_DARK, { at: [0, 0.15, 0] }, 3);
          facets(b, WHITE, [[[0.015, 0.09, 0], [0.11, 0.09, 0], [0.015, 0.25, 0]]]);
        }), 0.62);
      // Torre em faixas.
      const bands = 6;
      const radius = (k: number): number => 0.47 - k * 0.03 + (k ? 0 : 0.03);
      for (let i = 0; i < bands; i++) b.add(new CylinderGeometry(radius(i + 1), radius(i), 0.27, 14, 1, true), i % 2 ? WHITE : RED, { at: [0, 0.42 + i * 0.27, 0] });
      b.box([0.26, 0.4, 0.1], WHITE, { at: [0, 0.54, 0.45], rot: [-0.11, 0, 0] }, 0);
      b.box([0.18, 0.33, 0.1], TEAL, { at: [0, 0.52, 0.475], rot: [-0.11, 0, 0] }, 0);
      orb(b, 0.025, GOLD, { at: [0.05, 0.52, 0.535] }, 5, 3);
      for (const [y, z] of [[1.05, 0.385], [1.55, 0.325]] as const) {
        b.box([0.2, 0.24, 0.08], y > 1.5 ? RED : WHITE, { at: [0, y, z], rot: [-0.11, 0, 0] }, 0);
        b.box([0.12, 0.16, 0.08], LAMP, { at: [0, y, z + 0.015], rot: [-0.11, 0, 0] }, 0);
      }
      // Varanda, gaiola da luz e telhado.
      b.add(new CylinderGeometry(0.45, 0.33, 0.14, 14, 1, true), IRON, { at: [0, 1.96, 0] });
      b.cylinder(0.46, 0.46, 0.04, WHITE, { at: [0, 2.04, 0] }, 14);
      around(8, (a) => b.box([0.025, 0.2, 0.025], IRON, { at: [Math.cos(a) * 0.42, 2.14, Math.sin(a) * 0.42] }, 0));
      b.add(new TorusGeometry(0.42, 0.022, 3, 16), GOLD, { at: [0, 2.24, 0], rot: [Math.PI / 2, 0, 0] });
      around(6, (a) => b.cylinder(0.018, 0.018, 0.46, IRON, { at: [Math.cos(a) * 0.24, 2.28, Math.sin(a) * 0.24] }, 4));
      b.cylinder(0.3, 0.32, 0.06, WHITE, { at: [0, 2.52, 0] }, 14);
      lathe(b, RED, [[0.35, 2.54], [0.26, 2.68], [0.12, 2.82], [0.04, 2.88]], 14);
      orb(b, 0.075, GOLD, { at: [0, 2.93, 0] }, 7, 5);
      // Rolo de corda e o lampião daquela noite.
      for (const [y, r] of [[0.42, 0.17], [0.5, 0.165], [0.57, 0.15]] as const) b.add(new TorusGeometry(r, 0.05, 4, 10), y === 0.5 ? 0xe3cda0 : ROPE, { at: [0.52, y, 0.42], rot: [Math.PI / 2, 0, 0] });
      b.group({ at: [-0.46, 0.44, 0.5] }, () => {
        b.cylinder(0.09, 0.1, 0.05, IRON, { at: [0, 0.02, 0] }, 7);
        b.cylinder(0.07, 0.07, 0.16, LAMP, { at: [0, 0.12, 0] }, 7);
        b.cone(0.1, 0.08, IRON, { at: [0, 0.24, 0] }, 7);
        b.add(new TorusGeometry(0.06, 0.012, 3, 6, Math.PI), IRON, { at: [0, 0.27, 0] });
      });
    },
    moving: [
      (b) => {
        orb(b, 0.15, 0xfff2b8, {}, 8, 5);
        // Dois fachos curtos, que clareiam até sumir.
        for (const s of [-1, 1]) {
          b.cylinder(0.11, 0.14, 0.04, GOLD, { at: [s * 0.14, 0, 0], rot: [0, 0, (-s * Math.PI) / 2] }, 8);
          b.cylinder(0.24, 0.08, 0.66, 0xfff0b4, { at: [s * 0.54, 0, 0], rot: [0, 0, (-s * Math.PI) / 2], scale: [0.4, 1, 1] }, 8);
        }
      },
      (part, time) => {
        part.position.y = 2.29;
        part.rotation.y = time * 0.6;
      },
    ],
  },
  crateboat: {
    body(b) {
      const rows = [0.14, 0.33, 0.53] as const;
      const paint = (i: number): number => [WOOD_LIGHT, CREAM, BLUE][i]!;
      b.box([1.42, 0.06, 0.82], WOOD_DARK, { at: [-0.14, 0.1, 0] }, 0);
      rows.forEach((y, i) => {
        for (const s of [-1, 1]) {
          b.box([1.5, 0.155, 0.05], paint(i), { at: [-0.14, y, s * 0.43] }, 0.02);
          // As tábuas da proa se juntam na frente.
          b.box([0.72, 0.155, 0.05], paint(i), { at: [0.88, y, s * 0.215], rot: [0, s * 0.64, 0] }, 0.02);
        }
        b.box([0.05, 0.155, 0.86], paint(i), { at: [-0.88, y, 0] }, 0.02);
      });
      for (const s of [-1, 1]) for (const x of [-0.84, 0.58]) b.box([0.09, 0.62, 0.07], WOOD_DARK, { at: [x, 0.32, s * 0.4] }, 0);
      b.box([0.08, 0.74, 0.08], WOOD_DARK, { at: [1.17, 0.36, 0] }, 0);
      star(b, 0.14, GOLD, { at: [0.86, 0.55, 0.285], rot: [0, 0.64, 0] });
      // Ondas de papelão em volta.
      for (let i = 0; i < 6; i++) {
        const x = -0.9 + i * 0.36;
        for (const s of [-1, 1]) orb(b, 0.2, i % 2 ? WATER : 0x4fbfd0, { at: [x, 0.02, s * (i < 5 ? 0.56 : 0.44)], scale: [1.15, 0.85, 0.3] }, 7, 4);
      }
      // Mastro de vassoura, com a piaçava para cima.
      b.cylinder(0.04, 0.045, 2.3, WOOD_LIGHT, { at: [-0.12, 1.25, 0] }, 7);
      b.cylinder(0.075, 0.045, 0.14, RED, { at: [-0.12, 2.42, 0] }, 7);
      b.cylinder(0.24, 0.08, 0.4, 0xf0c45c, { at: [-0.12, 2.68, 0], scale: [1, 1, 0.6] }, 9);
      around(11, (a, i) => b.box([0.1, 0.44, 0.07], i % 2 ? 0xe0ac44 : 0xf7d583, { at: [-0.12 + Math.cos(a) * 0.17, 2.7 + (i % 3) * 0.02, Math.sin(a) * 0.1], rot: [Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.4] }, 0));
      // Almofada da capitã e luneta apontada para o Japão.
      b.box([0.42, 0.16, 0.5], ROSE, { at: [-0.62, 0.3, 0] }, 0.07);
      b.group({ at: [0.72, 0.62, 0], rot: [0, 0, 0.34] }, () => {
        b.cylinder(0.06, 0.05, 0.3, WOOD_DARK, { at: [-0.18, 0.07, 0], rot: [0, 0, -Math.PI / 2] }, 9);
        b.cylinder(0.078, 0.065, 0.28, 0x8c4a35, { at: [0.08, 0.07, 0], rot: [0, 0, -Math.PI / 2] }, 9);
        b.cylinder(0.095, 0.085, 0.16, GOLD, { at: [0.28, 0.07, 0], rot: [0, 0, -Math.PI / 2] }, 9);
        for (const x of [-0.05, -0.33]) b.cylinder(0.075, 0.075, 0.04, GOLD, { at: [x, 0.07, 0], rot: [0, 0, -Math.PI / 2] }, 9);
        b.cylinder(0.075, 0.075, 0.02, PALETTE.glass, { at: [0.362, 0.07, 0], rot: [0, 0, -Math.PI / 2] }, 9);
      });
      // Mapa pendurado no costado: X vermelho é tesouro.
      b.group({ at: [-0.42, 0.42, 0.5], rot: [-0.2, 0, -0.05] }, () => {
        b.box([0.64, 0.42, 0.02], PAPER, {}, 0);
        for (const s of [-1, 1]) b.cylinder(0.035, 0.035, 0.46, 0xe3c48c, { at: [s * 0.33, 0, 0.01] }, 6);
        orb(b, 0.13, LEAF_LIGHT, { at: [0.13, 0.03, 0.01], scale: [1.1, 0.8, 0.1] }, 7, 4);
        for (const s of [-1, 1]) {
          b.box([0.17, 0.045, 0.02], RED, { at: [0.14, 0.03, 0.03], rot: [0, 0, (s * Math.PI) / 4] }, 0);
          b.box([0.09, 0.028, 0.02], BLUE, { at: [-0.2, 0.12, 0.015], rot: [0, 0, (s * Math.PI) / 4] }, 0);
        }
        for (const [x, y] of [[-0.22, -0.02], [-0.18, -0.1], [-0.1, -0.13], [-0.02, -0.1]] as const) b.box([0.04, 0.025, 0.01], WOOD_DARK, { at: [x, y, 0.015], rot: [0, 0, x * 3] }, 0);
      });
    },
    moving: [
      (b) => {
        // Lençol estufado, preso por pregadores.
        const [w, h] = [1.34, 1.18];
        const swell = (x: number, y: number): number => 0.2 * Math.cos((x / w) * Math.PI) * Math.cos((y / h) * 2.2) + 0.03 * Math.sin(x * 9) * (0.5 - y / h);
        const band = (from: number, to: number, color: number): void => {
          const g = new PlaneGeometry(w, to - from, 8, Math.max(1, Math.round((to - from) * 5)));
          const p = g.getAttribute('position');
          for (let i = 0; i < p.count; i++) {
            const y = p.getY(i) + (from + to) / 2;
            p.setXYZ(i, p.getX(i), y, swell(p.getX(i), y));
          }
          g.computeVertexNormals();
          b.add(g, color, { at: [0, -h / 2, 0] });
        };
        band(-0.59, -0.5, 0x9cc9e8);
        band(-0.5, -0.42, WHITE);
        band(-0.42, -0.33, 0x9cc9e8);
        band(-0.33, 0.59, WHITE);
        b.cylinder(0.03, 0.03, 1.5, WOOD_DARK, { at: [0, 0.02, 0], rot: [0, 0, Math.PI / 2] }, 6);
        for (const x of [-0.56, -0.2, 0.2, 0.56]) b.box([0.05, 0.13, 0.08], x < 0 ? RED : YELLOW, { at: [x, 0, 0.01] }, 0);
        star(b, 0.34, GOLD, { at: [0, -0.52, 0.2] });
        star(b, 0.34, GOLD, { at: [0, -0.52, 0.16] });
        b.box([0.17, 0.17, 0.015], PINK, { at: [0.46, -0.82, 0.125], rot: [0.1, 0.35, 0.15] }, 0);
      },
      (part, time) => {
        part.position.set(-0.12, 2.12, 0.07);
        part.rotation.set(Math.sin(time * 1.4) * 0.03 - 0.02, Math.sin(time * 0.8) * 0.1, 0);
      },
    ],
  },
  windowbench: {
    body(b) {
      const [faded, mint] = [0x7fb2cf, 0x9ad0bf];
      // Assento de tábuas de várias casas, cada uma com a cor da sua.
      [faded, CREAM, mint].forEach((color, i) => {
        const z = -0.1 + i * 0.2;
        b.box([1.96, 0.09, 0.185], color, { at: [0, 0.47, z] }, 0.03);
        for (const x of [-0.82, 0.82]) orb(b, 0.024, IRON, { at: [x, 0.52, z] }, 4, 2);
      });
      for (const x of [-0.8, 0.8]) {
        b.box([0.11, 0.72, 0.52], WOOD, { at: [x, 0.1, 0.08] }, 0.03);
        b.box([0.13, 0.08, 0.6], WOOD_DARK, { at: [x, 0.39, 0.1] }, 0);
      }
      b.box([1.5, 0.12, 0.05], WOOD, { at: [0, 0.32, 0.28] }, 0);
      // O encosto é a janela inteira, com o vão aberto para a praia.
      for (const x of [-0.62, 0.62]) b.box([0.12, 2.05, 0.13], WHITE, { at: [x, 0.92, -0.27] }, 0.02);
      [mint, faded].forEach((color, i) => b.box([1.14, 0.17, 0.06], color, { at: [0, 0.62 + i * 0.185, -0.26] }, 0.02));
      b.box([1.56, 0.1, 0.27], WHITE, { at: [0, 0.96, -0.22] }, 0.03);
      b.box([1.52, 0.15, 0.2], WHITE, { at: [0, 1.96, -0.26] }, 0.03);
      b.box([1.72, 0.07, 0.3], RED, { at: [0, 2.07, -0.25] }, 0.02);
      for (let i = 0; i < 5; i++) b.cylinder(0.018, 0.018, 0.07, IRON, { at: [-0.44 + i * 0.22, 1.86, -0.17], rot: [Math.PI / 2, 0, 0] }, 4);
      // Venezianas escancaradas.
      for (const s of [-1, 1]) {
        b.group({ at: [s * 0.68, 1.45, -0.22], rot: [0, -s * 0.42, 0] }, () => {
          const [w, h] = [0.48, 0.9];
          for (const e of [0, 1]) b.box([0.07, h, 0.07], TEAL, { at: [s * (0.035 + e * (w - 0.07)), 0, 0] }, 0);
          for (const y of [-h / 2, 0, h / 2]) b.box([w, 0.07, 0.07], TEAL, { at: [(s * w) / 2, y, 0] }, 0);
          for (let i = 0; i < 8; i++) b.box([w - 0.1, 0.085, 0.02], 0x55bdb0, { at: [(s * w) / 2, (i < 4 ? -0.36 : 0.09) + (i % 4) * 0.09, 0], rot: [0.55, 0, 0] }, 0);
          orb(b, 0.03, GOLD, { at: [s * (w - 0.04), 0, 0.045] }, 5, 3);
        });
      }
      // Vaso no parapeito, almofada e o martelo de abrir porta.
      b.cylinder(0.1, 0.07, 0.14, 0xd0774a, { at: [-0.4, 1.08, -0.19] }, 8);
      tuft(b, 0.12, LEAF, [-0.4, 1.2, -0.19]);
      for (const [x, y] of [[-0.47, 1.27], [-0.33, 1.26], [-0.4, 1.33]] as const) flower(b, [x, y, -0.15], 0.062, x === -0.4 ? YELLOW : PINK, [0.8, 0, 0]);
      b.group({ at: [-0.6, 0.71, -0.02], rot: [-0.3, 0.18, 0.12] }, () => {
        b.box([0.42, 0.38, 0.17], YELLOW, {}, 0.08);
        for (const x of [-0.09, 0.09]) b.box([0.05, 0.36, 0.175], CREAM, { at: [x, 0, 0] }, 0);
      });
      b.group({ at: [0.5, 0.56, 0.12], rot: [0, 0.5, 0] }, () => {
        b.cylinder(0.026, 0.03, 0.42, WOOD_DARK, { rot: [0, 0, Math.PI / 2] }, 6);
        b.box([0.09, 0.1, 0.24], IRON, { at: [0.2, 0.02, 0] }, 0.02);
      });
    },
    moving: [
      (b) => {
        ([[0.1, 1, GOLD], [0.18, 1.15, 0xb87a4a], [0.07, 1.25, GOLD], [0.2, 1, 0x8f989f], [0.1, 1.1, 0xe09a2a]] as const).forEach(([drop, size, color], i) => hangingKey(b, -0.44 + i * 0.22, drop, size, color));
      },
      (part, time) => {
        part.position.set(0, 1.86, -0.15);
        part.rotation.set(Math.sin(time * 1.7) * 0.12, 0, Math.sin(time * 1.1) * 0.05);
      },
    ],
  },
  shadetree: {
    body(b) {
      const bark = 0x9a6845;
      tube(b, [[0, -0.1, 0], [0.03, 0.55, 0], [-0.02, 1.15, 0.02], [0.02, 1.85, 0], [0.02, 2.2, 0]], [0.21, 0.13, 0.115, 0.1, 0.08], bark, 6, 8);
      for (const [x, z] of [[-0.75, 0.1], [0.72, 0.2], [0.05, -0.6]] as const) tube(b, [[0, 1.25, 0], [x * 0.45, 1.62, z * 0.4], [x, 2.05, z]], [0.09, 0.07, 0.05], bark, 3, 5);
      around(4, (a) => b.cone(0.09, 0.34, bark, { at: [Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17], rot: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9] }, 5), 0.4);
      // Estaca com laço: ainda é uma muda grande.
      b.cylinder(0.035, 0.04, 1.35, WOOD_LIGHT, { at: [0.2, 0.6, 0.06], rot: [0, 0, 0.09] }, 6);
      b.add(new TorusGeometry(0.17, 0.028, 4, 10), ROSE, { at: [0.08, 0.98, 0.03], rot: [Math.PI / 2, 0, 0] });
      for (const s of [-1, 1]) b.cone(0.055, 0.15, ROSE, { at: [0.08 + s * 0.08, 0.98, 0.21], rot: [0, 0, (s * Math.PI) / 2], scale: [1, 1, 0.5] }, 4);
      // Rodinha de pedras, grama e flores no pé.
      around(11, (a, i) => orb(b, 0.105, i % 3 ? STONE_LIGHT : STONE, { at: [Math.cos(a) * 0.62, 0.04, Math.sin(a) * 0.62], rot: [0, a, 0], scale: [0.9, 0.75, 1.25] }, 5, 3), 0.1);
      b.cylinder(0.58, 0.6, 0.2, 0x8a5a3c, { at: [0, -0.06, 0] }, 14);
      for (const [x, z, color] of [[-0.3, 0.36, PINK], [0.36, -0.28, YELLOW], [-0.38, -0.2, WHITE]] as const) {
        tuft(b, 0.13, LEAF, [x, 0.08, z]);
        flower(b, [x, 0.22, z + 0.03], 0.085, color);
      }
      // O regador que a Rosa pediu para segurar junto.
      b.group({ at: [-0.36, 0, 0.46], rot: [0, 0.2, 0], scale: [0.95, 0.95, 0.95] }, () => {
        b.cylinder(0.15, 0.18, 0.3, TEAL, { at: [0, 0.15, 0] }, 10);
        b.cylinder(0.16, 0.16, 0.04, 0x55bdb0, { at: [0, 0.3, 0] }, 10);
        b.cylinder(0.03, 0.045, 0.36, TEAL, { at: [-0.25, 0.24, 0], rot: [0, 0, 0.85] }, 6);
        b.cylinder(0.09, 0.04, 0.08, GOLD, { at: [-0.4, 0.37, 0], rot: [0, 0, 0.85] }, 8);
        b.add(new TorusGeometry(0.14, 0.024, 4, 8, Math.PI), GOLD, { at: [0.02, 0.3, 0] });
        b.add(new TorusGeometry(0.11, 0.024, 4, 7, Math.PI), GOLD, { at: [0.15, 0.17, 0], rot: [0, 0, -Math.PI / 2] });
      });
      // Banquinho com o envelope da avó.
      b.group({ at: [0.56, 0, 0.46], rot: [0, -0.3, 0] }, () => {
        b.cylinder(0.25, 0.24, 0.08, WOOD_LIGHT, { at: [0, 0.37, 0] }, 12);
        around(3, (a) => b.cylinder(0.035, 0.035, 0.46, WOOD_DARK, { at: [Math.cos(a) * 0.15, 0.15, Math.sin(a) * 0.15], rot: [Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2] }, 5), Math.PI / 2);
        b.group({ at: [0, 0.425, 0.01], rot: [0, 0.25, 0] }, () => {
          b.box([0.34, 0.025, 0.24], PAPER, {}, 0);
          facets(b, 0xe8cf9c, [[[-0.17, 0.016, -0.12], [0, 0.016, 0.03], [0.17, 0.016, -0.12]]]);
          orb(b, 0.035, RED, { at: [0, 0.016, 0.02], scale: [1, 0.5, 1] }, 6, 3);
        });
      });
    },
    moving: [
      (b) => {
        // Copa larga e baixa: a sombra vem antes da altura.
        const [dark, mid, light] = [0x4f9d46, 0x6bb84f, 0x97d25f];
        for (const [x, y, z, r, color, detail] of [
          [-0.72, 0.42, 0.12, 0.66, mid, 1], [0.66, 0.42, 0.2, 0.68, mid, 1], [0.02, 0.86, 0.02, 0.76, light, 2],
          [-0.05, 0.4, 0.68, 0.52, mid, 1], [0.05, 0.42, -0.7, 0.56, dark, 1], [1.05, 0.3, -0.15, 0.4, dark, 1], [-1.08, 0.28, -0.08, 0.38, dark, 1],
        ] as const) b.blob(r, color, { at: [x, y, z], scale: [1, 0.68, 1] }, 0.07, detail);
        for (const [x, y, z, color] of [
          [-0.9, 0.78, 0.42, WHITE], [-0.42, 0.72, 0.74, PINK], [-0.55, 1.02, 0.42, WHITE], [0, 1.06, 0.66, PINK], [0.42, 0.92, 0.7, WHITE], [0.95, 0.72, 0.62, PINK],
          [0.24, 1.36, 0.3, WHITE], [-0.24, 1.34, 0.12, PINK], [0.72, 1.02, 0.18, WHITE], [0.16, 0.6, 1.12, WHITE], [-1.24, 0.5, 0.2, PINK], [1.3, 0.42, 0.16, WHITE], [0.1, 1.2, -0.48, PINK], [-0.72, 0.84, -0.3, WHITE], [0.75, 0.8, -0.4, PINK],
        ] as const) flower(b, [x, y, z], 0.13, color, [z > 0 ? 0.65 : -0.4, 0, -x * 0.5]);
        // Borboletas passeando em volta da copa.
        for (const [x, y, z, turn, color] of [[-1.05, 1.12, 0.6, 0.5, YELLOW], [1.02, 1.2, 0.5, -0.6, 0x8fb8f0], [0.98, 0.06, 0.92, -0.3, ORANGE]] as const) {
          b.group({ at: [x, y, z], rot: [0.5, turn, 0] }, () => {
            for (const s of [-1, 1]) facets(b, color, [[[0, 0, 0.07], [s * 0.17, 0.09, 0.13], [s * 0.15, 0.08, 0], [0, 0, -0.01]], [[0, 0, 0.01], [s * 0.12, 0.07, 0], [s * 0.1, 0.05, -0.11], [0, 0, -0.07]]]);
            b.box([0.025, 0.025, 0.18], DARK, {}, 0);
          });
        }
      },
      (part, time) => {
        part.position.y = 1.78;
        part.rotation.set(Math.cos(time * 0.8) * 0.012, Math.sin(time * 0.45) * 0.05, Math.sin(time * 1.1) * 0.018);
      },
    ],
  },
  porchset: {
    body(b) {
      // Varandinha de tábuas.
      b.box([2.32, 0.4, 1.12], WOOD_DARK, { at: [0, -0.1, 0] }, 0);
      for (let i = 0; i < 5; i++) b.box([2.42, 0.08, 0.235], i % 2 ? 0xcf945c : WOOD_LIGHT, { at: [0, 0.13, (i - 2) * 0.245] }, 0.02);
      // Duas malas: a de roupa embaixo, a de cabo de computador em cima.
      b.group({ at: [-0.58, 0.17, 0.04], rot: [0, 0.14, 0] }, () => {
        suitcase(b, [0.96, 0.33, 0.6], 0xb8693f, 0x7a4632);
        b.cylinder(0.075, 0.075, 0.02, YELLOW, { at: [-0.14, 0.12, 0.302], rot: [Math.PI / 2, 0, 0] }, 9);
        b.box([0.15, 0.1, 0.02], PALETTE.glass, { at: [0.12, 0.12, 0.302], rot: [0, 0, 0.15] }, 0);
        b.group({ at: [0.03, 0.33, -0.01], rot: [0, -0.24, 0] }, () => {
          suitcase(b, [0.78, 0.27, 0.5], TEAL, CREAM);
          tube(b, [[0.36, 0.15, 0.12], [0.46, 0.17, 0.16], [0.5, 0.02, 0.2], [0.47, -0.16, 0.24], [0.56, -0.25, 0.26]], [0.02, 0.02, 0.02], IRON, 8, 4);
          b.box([0.1, 0.05, 0.06], IRON, { at: [0.6, -0.27, 0.27], rot: [0, 0, -0.3] }, 0);
          // Caneca e plantinha.
          b.cylinder(0.095, 0.085, 0.18, RED, { at: [0.18, 0.36, 0.08] }, 10);
          b.cylinder(0.075, 0.075, 0.01, 0x5a3523, { at: [0.18, 0.453, 0.08] }, 8);
          b.add(new TorusGeometry(0.055, 0.02, 4, 7, Math.PI), RED, { at: [0.27, 0.36, 0.08], rot: [0, 0, -Math.PI / 2] });
          b.cylinder(0.13, 0.09, 0.18, CREAM, { at: [-0.17, 0.36, 0] }, 9);
          around(8, (a, i) => b.add(leaf(0.3, 0.13, 0.1, i % 2 ? 0.05 : -0.1, 2), i % 2 ? LEAF : LEAF_LIGHT, { at: [-0.17, 0.43, 0], rot: [0, a, i % 2 ? 0.35 : 0.8] }));
        });
      });
      // Cadeira de praia de pano listrado.
      b.group({ at: [CHAIR.x, 0.15, CHAIR.z], rot: [0, CHAIR.turn, 0] }, () => {
        const half = 0.32;
        for (const s of [-1, 1]) {
          const x = s * (half + 0.035);
          tube(b, [[x, 1.33, -0.53], [x, 0.02, 0.44]], [0.035, 0.035], WOOD_LIGHT, 1, 5);
          tube(b, [[x, 0.02, -0.4], [x, 0.62, 0.5]], [0.035, 0.035], WOOD_LIGHT, 1, 5);
          orb(b, 0.045, GOLD, { at: [x, 0.3, 0.02] }, 5, 3);
        }
        for (const [y, z] of [[1.31, -0.52], [0.61, 0.49], [0.05, -0.38], [0.05, 0.42]] as const) b.cylinder(0.035, 0.035, half * 2 + 0.12, WOOD_LIGHT, { at: [0, y, z], rot: [0, 0, Math.PI / 2] }, 6);
        for (let s = 0; s < 5; s++) {
          const [x0, x1] = [-half + s * half * 0.4, -half + (s + 1) * half * 0.4];
          facets(b, s % 2 ? CREAM : BLUE, SLING.slice(1).map(([y1, z1], i) => {
            const [y0, z0] = SLING[i]!;
            return [[x0, y0, z0], [x0, y1, z1], [x1, y1, z1], [x1, y0, z0]];
          }));
        }
      });
      // Caixa de correio: o endereço dele agora é este.
      b.cylinder(0.035, 0.04, 0.95, WOOD_DARK, { at: [0, 0.6, -0.42] }, 6);
      b.box([0.26, 0.17, 0.38], RED, { at: [0, 1.12, -0.38] }, 0);
      b.cylinder(0.13, 0.13, 0.38, RED, { at: [0, 1.2, -0.38], rot: [Math.PI / 2, 0, 0] }, 10);
      b.box([0.14, 0.1, 0.02], WHITE, { at: [0, 1.17, -0.185] }, 0);
      b.box([0.025, 0.2, 0.025], WHITE, { at: [0.15, 1.27, -0.34] }, 0);
      b.box([0.02, 0.09, 0.13], YELLOW, { at: [0.15, 1.36, -0.29] }, 0);
      // A gaivota de toda manhã, no encosto da cadeira.
      b.group({ at: GULL, rot: [0, -0.5, 0] }, () => {
        orb(b, 0.17, WHITE, { rot: [-0.25, 0, 0], scale: [0.85, 0.85, 1.35] }, 9, 6);
        for (const s of [-1, 1]) {
          orb(b, 0.15, 0xaab8c4, { at: [s * 0.1, 0.03, -0.06], rot: [-0.15, s * 0.12, 0], scale: [0.45, 0.65, 1.45] }, 7, 4);
          b.cylinder(0.012, 0.012, 0.14, ORANGE, { at: [s * 0.06, -0.19, 0.02] }, 4);
        }
        b.cone(0.07, 0.2, IRON, { at: [0, 0.03, -0.28], rot: [-Math.PI / 2, 0, 0], scale: [1, 1, 0.5] }, 4);
        b.cylinder(0.08, 0.1, 0.16, WHITE, { at: [0, 0.13, 0.13], rot: [0.35, 0, 0] }, 7);
      });
    },
    moving: [
      (b) => {
        orb(b, 0.115, WHITE, { at: [0, 0.06, 0.02] }, 9, 6);
        b.cone(0.042, 0.17, ORANGE, { at: [0, 0.04, 0.18], rot: [Math.PI / 2 + 0.12, 0, 0] }, 6);
        for (const s of [-1, 1]) orb(b, 0.024, DARK, { at: [s * 0.075, 0.09, 0.095] }, 5, 3);
      },
      (part, time) => {
        // Olha para um lado, espera, olha para o outro.
        const look = Math.sin(time * 0.7);
        part.position.set(GULL[0] - 0.08, GULL[1] + 0.2, GULL[2] + 0.15);
        part.rotation.set(Math.sin(time * 1.9) * 0.06, -0.5 + Math.tanh(look * 5) * 0.75, 0);
      },
    ],
  },
};
