import { LatheGeometry, TorusGeometry, Vector2 } from 'three';
import { PALETTE } from '../config/palette';
import type { DecorationId } from '../data/decorations';
import type { ShapeBuilder, Vec3 } from '../render/ShapeBuilder';
import { GOLD, facets } from './buildingParts';
import { leaf } from './cropModels';
import type { DecorationPose } from './decorationModels';
import { TAU, around, flower, gores, orb, tube, tuft } from './decorationParts';

type Draw = (b: ShapeBuilder) => void;
export type ExtraDecorationId = Extract<DecorationId, 'hammock' | 'balloon' | 'compass'>;

const STONE_LIGHT = 0xcfcabd;
const BARK = 0xa87548;
const DEEP_BLUE = 0x34639c;
const GOLD_DARK = 0xe09a2a;
const { red: RED, cream: CREAM, teal: TEAL, blue: BLUE, rope: ROPE, wood: WOOD, woodLight: WOOD_LIGHT, woodDark: WOOD_DARK, leaf: LEAF, leafLight: LEAF_LIGHT } = PALETTE;

/** Coqueiro baixo, inclinado para `side`. */
function leaningPalm(b: ShapeBuilder, x: number, side: number, height: number, lean: number): void {
  const at = (t: number): number => x + side * lean * t ** 1.6;
  const parts = 6;
  tuft(b, 0.34, PALETTE.sand, [x, 0, 0], [1.1, 0.4, 1]);
  for (let i = 0; i < parts; i++) {
    const [t0, t1] = [i / parts, (i + 1) / parts];
    b.cylinder(0.105, 0.155 - t0 * 0.035, height / parts + 0.06, i % 2 ? 0xc99763 : BARK, {
      at: [(at(t0) + at(t1)) / 2, ((t0 + t1) * height) / 2 - 0.05, 0],
      rot: [0, 0, -Math.atan2(at(t1) - at(t0), height / parts)],
    }, 7);
  }
  const top: Vec3 = [at(1), height, 0];
  around(9, (a, i) => b.add(leaf(i % 2 ? 1.02 : 0.9, 0.42, 0.3, i % 2 ? 0.42 : 0.14, 4), i % 2 ? LEAF : LEAF_LIGHT, { at: top, rot: [0, a, 0] }), side * 0.2);
  around(3, (a) => orb(b, 0.12, WOOD_DARK, { at: [top[0] + Math.cos(a) * 0.13, height - 0.12, Math.sin(a) * 0.13] }, 6, 4), 0.5);
}

const HAMMOCK = { half: 0.84, high: 1.18, low: 0.6, width: 0.68 };

/** Ponto do pano: `u` vai de uma ponta à outra (-1 a 1) e `v` atravessa a rede (-1 a 1). */
function clothPoint(u: number, v: number): Vec3 {
  const { half, high, low, width } = HAMMOCK;
  const sag = high - (high - low) * (1 - u * u);
  // Aberta no meio e fechada nas pontas; as beiras ficam mais altas que o fundo.
  const open = 0.3 + 0.7 * Math.sqrt(1 - Math.abs(u) ** 3);
  return [u * half, sag + v * v * 0.17 * open, (v * width * open) / 2];
}

const BALLOON = {
  /** Do alto para a boca: [raio, altura]. */
  profile: [[0.02, 2.62], [0.36, 2.56], [0.72, 2.38], [1.02, 2.08], [1.19, 1.7], [1.22, 1.32], [1.1, 0.94], [0.86, 0.58], [0.58, 0.28], [0.36, 0.06], [0.3, -0.06]] as const,
  base: 1.55,
  basket: 0.34,
};

export const EXTRA_DECORATIONS: Record<ExtraDecorationId, { body: Draw; moving?: [Draw, DecorationPose] }> = {
  hammock: {
    body(b) {
      leaningPalm(b, -1.15, -1, 2.55, 0.5);
      leaningPalm(b, 1.15, 1, 2.3, 0.45);
      const [stripes, parts] = [9, 9];
      for (let s = 0; s < stripes; s++) {
        const [v0, v1] = [(s / stripes) * 2 - 1, ((s + 1) / stripes) * 2 - 1];
        facets(b, s % 2 ? CREAM : RED, Array.from({ length: parts }, (_, i) => {
          const [u0, u1] = [(i / parts) * 2 - 1, ((i + 1) / parts) * 2 - 1];
          return [clothPoint(u0, v1), clothPoint(u1, v1), clothPoint(u1, v0), clothPoint(u0, v0)];
        }));
      }
      // Franja nas duas beiras.
      const knots = 16;
      for (const v of [-1, 1]) {
        for (let i = 0; i < knots; i++) {
          const [p, q] = [clothPoint((i / knots) * 1.7 - 0.85, v), clothPoint(((i + 1) / knots) * 1.7 - 0.85, v)];
          const drop = 0.21;
          facets(b, CREAM, [[p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - drop, p[2] + v * 0.03], q]]);
          b.box([q[0] - p[0] + 0.02, 0.035, 0.035], CREAM, { at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], rot: [0, -Math.atan2(q[2] - p[2], q[0] - p[0]), Math.atan2(q[1] - p[1], q[0] - p[0])] }, 0);
        }
      }
      // Os punhos: cordas que se juntam no nó do tronco.
      for (const side of [-1, 1]) {
        const knot: Vec3 = [side * 1.27, 1.46, 0];
        for (const v of [-1, 0, 1]) tube(b, [clothPoint(side, v), knot], [0.016, 0.02], ROPE, 1, 4);
        b.add(new TorusGeometry(0.16, 0.04, 4, 8), ROPE, { at: [side * 1.33, 1.48, 0], rot: [Math.PI / 2, side * 0.25, 0] });
        b.add(new TorusGeometry(0.16, 0.04, 4, 8), ROPE, { at: [side * 1.35, 1.56, 0], rot: [Math.PI / 2, side * 0.25, 0] });
      }
      // Almofada, e um coco gelado esperando na areia.
      b.box([0.28, 0.13, 0.42], PALETTE.yellow, { at: [0.46, 0.92, 0], rot: [0, 0, 0.62] }, 0.05);
      orb(b, 0.15, 0x7fbf4a, { at: [0.98, 0.13, 0.34] }, 8, 6);
      b.cylinder(0.09, 0.1, 0.03, CREAM, { at: [0.98, 0.265, 0.34] }, 8);
      b.cylinder(0.015, 0.015, 0.2, RED, { at: [1.02, 0.36, 0.34], rot: [0, 0, -0.35] }, 4);
      for (const [x, z, k] of [[-1.42, 0.2, 1], [-0.95, -0.22, 0.8], [1.42, -0.12, 1]] as const) tuft(b, 0.17 * k, LEAF, [x, 0.04, z], [1.1, 0.8, 1]);
      flower(b, [-1.4, 0.2, 0.24], 0.08, PALETTE.pink);
      flower(b, [1.45, 0.19, -0.05], 0.08, PALETTE.white);
    },
  },
  balloon: {
    body(b) {
      // Tablado redondo, com degrau.
      b.cylinder(0.92, 0.98, 0.5, STONE_LIGHT, { at: [0, -0.16, 0] }, 18);
      b.cylinder(0.86, 0.86, 0.06, WOOD_LIGHT, { at: [0, 0.11, 0] }, 18);
      b.cylinder(0.62, 0.62, 0.02, CREAM, { at: [0, 0.145, 0] }, 18);
      b.cylinder(0.5, 0.5, 0.02, TEAL, { at: [0, 0.155, 0] }, 18);
      // As cordas entram na borda do cesto, que sobe e desce em volta delas.
      around(4, (a) => {
        const at = (r: number, y: number): Vec3 => [Math.cos(a) * r, y, Math.sin(a) * r];
        b.cylinder(0.05, 0.065, 0.36, WOOD_DARK, { at: at(0.98, 0.14) }, 6);
        tube(b, [at(0.95, 0.27), at(0.62, 0.42), at(0.3, 0.74)], [0.022, 0.022, 0.022], ROPE, 4, 4);
      }, Math.PI / 4);
      around(4, (a, i) => {
        const [x, z] = [Math.cos(a) * 0.98, Math.sin(a) * 0.98];
        tuft(b, 0.17, i % 2 ? LEAF : LEAF_LIGHT, [x, 0.05, z]);
        flower(b, [x, 0.22, z + 0.03], 0.09, [RED, PALETTE.yellow, PALETTE.pink, PALETTE.white][i]!);
      }, 0.25);
    },
    moving: [
      (b) => {
        const { profile, base, basket } = BALLOON;
        const points = [...profile].reverse().map(([r, y]) => new Vector2(r, y));
        b.group({ at: [0, base, 0] }, () => {
          around(12, (a, i) => b.add(new LatheGeometry(points, 2, a, TAU / 12), [RED, CREAM, TEAL][i % 3]!));
          // Faixa, coroa e barra da boca.
          b.add(new LatheGeometry([[1.225, 1.2], [1.245, 1.27], [1.24, 1.35]].map(([r, y]) => new Vector2(r, y)), 24), GOLD);
          gores(b, [[0.4, 0.13], [0.33, -0.14]], 12, [CREAM, RED]);
          b.cylinder(0.12, 0.2, 0.08, GOLD, { at: [0, 2.63, 0] }, 10);
          orb(b, 0.1, GOLD, { at: [0, 2.73, 0] }, 7, 5);
        });
        // Cesto de vime em fileiras trançadas.
        b.group({ at: [0, basket, 0] }, () => {
          for (let i = 0; i < 5; i++) {
            const r = 0.35 + i * 0.012;
            b.cylinder(r + 0.012, r, 0.115, i % 2 ? WOOD : 0xd8a466, { at: [0, 0.06 + i * 0.112, 0] }, 12);
          }
          around(12, (a, i) => {
            for (let k = i % 2; k < 5; k += 2) b.box([0.05, 0.07, 0.09], i % 2 ? 0xd8a466 : WOOD, { at: [Math.cos(a) * (0.36 + k * 0.012), 0.06 + k * 0.112, Math.sin(a) * (0.36 + k * 0.012)], rot: [0, -a, 0] }, 0);
          });
          b.cylinder(0.35, 0.35, 0.02, 0x6b4327, { at: [0, 0.565, 0] }, 12);
          b.add(new TorusGeometry(0.41, 0.045, 4, 14), WOOD_DARK, { at: [0, 0.59, 0], rot: [Math.PI / 2, 0, 0] });
          // Sacos de areia do lado de fora.
          around(4, (a) => {
            b.cylinder(0.05, 0.095, 0.2, ROPE, { at: [Math.cos(a) * 0.48, 0.3, Math.sin(a) * 0.48] }, 6);
            b.cylinder(0.065, 0.03, 0.07, 0xe3cda0, { at: [Math.cos(a) * 0.48, 0.42, Math.sin(a) * 0.48] }, 6);
          }, Math.PI / 2);
          around(6, (a) => tube(b, [[Math.cos(a) * 0.39, 0.58, Math.sin(a) * 0.39], [Math.cos(a) * 0.33, base - basket - 0.08, Math.sin(a) * 0.33]], [0.018, 0.018], WOOD_DARK, 1, 4), 0.3);
          // Maçarico com a chama.
          b.cylinder(0.1, 0.08, 0.12, PALETTE.iron, { at: [0, 0.86, 0] }, 8);
          b.box([0.62, 0.035, 0.035], PALETTE.iron, { at: [0, 0.82, 0] }, 0);
          b.cone(0.09, 0.3, 0xffa63d, { at: [0, 1.06, 0] }, 6);
        });
      },
      (part, time) => {
        part.position.y = 0.08 + Math.sin(time * 0.9) * 0.07;
        part.rotation.set(Math.cos(time * 0.7) * 0.012, 0, Math.sin(time * 0.55) * 0.018);
      },
    ],
  },
  compass: {
    body(b) {
      const at = (a: number, r: number, y: number): Vec3 => [Math.sin(a) * r, y, -Math.cos(a) * r];
      // O chão desce fundo, para a praça assentar em terreno inclinado.
      b.cylinder(1.62, 1.7, 0.6, PALETTE.stoneDark, { at: [0, -0.2, 0] }, 28);
      b.cylinder(1.42, 1.42, 0.05, PALETTE.white, { at: [0, 0.115, 0] }, 28);
      around(20, (a, i) => b.box([0.49, 0.16, 0.26], i % 2 ? STONE_LIGHT : CREAM, { at: at(a, 1.54, 0.14), rot: [0, -a, 0] }, 0.04), TAU / 40);
      // Aro azul e dourado, em pastilhas.
      around(32, (a, i) => {
        const w = TAU / 64 - 0.012;
        facets(b, i % 4 ? BLUE : GOLD, [[at(a - w, 1.24, 0.15), at(a - w, 1.35, 0.15), at(a + w, 1.35, 0.15), at(a + w, 1.24, 0.15)]]);
      });
      b.cylinder(1.18, 1.18, 0.02, 0xf3e3bd, { at: [0, 0.142, 0] }, 28);
      // Pontas partidas ao meio, uma metade clara e outra escura.
      const point = (a: number, length: number, waist: number, half: number, colors: readonly [number, number], y: number): void => {
        const [tip, center]: Vec3[] = [at(a, length, y), [0, y + 0.06, 0]];
        facets(b, colors[0], [[center!, tip!, at(a - half, waist, y)]]);
        facets(b, colors[1], [[center!, at(a + half, waist, y), tip!]]);
      };
      around(4, (a) => point(a, 0.98, 0.36, TAU / 16, [GOLD, GOLD_DARK], 0.158), TAU / 8);
      around(4, (a) => point(a, 1.22, 0.4, TAU / 8, [BLUE, DEEP_BLUE], 0.17));
      // O norte leva uma flecha dourada.
      facets(b, GOLD, [[at(0, 1.44, 0.235), at(0.14, 1.2, 0.2), at(-0.14, 1.2, 0.2)]]);
      // Pedestal da esfera.
      b.cylinder(0.33, 0.37, 0.18, STONE_LIGHT, { at: [0, 0.22, 0] }, 8);
      b.cylinder(0.14, 0.2, 0.42, CREAM, { at: [0, 0.5, 0] }, 8);
      b.cylinder(0.27, 0.2, 0.12, STONE_LIGHT, { at: [0, 0.74, 0] }, 8);
      b.cylinder(0.225, 0.225, 0.05, GOLD, { at: [0, 0.33, 0] }, 8);
      // Meia-lua que segura a esfera.
      b.add(new TorusGeometry(0.56, 0.035, 4, 12, Math.PI), GOLD_DARK, { at: [0, 1.36, 0], rot: [0, 0, Math.PI] });
    },
    moving: [
      (b) => {
        const ring = (radius: number, tube: number, color: number, rot: Vec3): ShapeBuilder => b.add(new TorusGeometry(radius, tube, 4, 20), color, { rot });
        b.group({ rot: [0, 0, 0.4] }, () => {
          ring(0.49, 0.03, GOLD, [0, 0, 0]);
          ring(0.49, 0.03, GOLD, [0, Math.PI / 2, 0]);
          ring(0.5, 0.045, GOLD_DARK, [Math.PI / 2, 0, 0]);
          ring(0.44, 0.03, 0xffdf85, [Math.PI / 2 + 0.41, 0, 0]);
          // Eixo com ponta de flecha, e o mundo no meio.
          b.cylinder(0.022, 0.022, 1.3, GOLD_DARK, {}, 5);
          b.cone(0.07, 0.17, GOLD, { at: [0, 0.72, 0] }, 6);
          orb(b, 0.06, GOLD, { at: [0, -0.66, 0] }, 6, 4);
          orb(b, 0.19, BLUE, {}, 10, 7);
          for (const [a, y] of [[0.3, 0.05], [2.2, -0.04], [4.1, 0.07]] as const) orb(b, 0.09, LEAF_LIGHT, { at: [Math.cos(a) * 0.125, y, Math.sin(a) * 0.125], scale: [1, 0.9, 1] }, 6, 4);
        });
      },
      (part, time) => {
        part.position.y = 1.36;
        part.rotation.y = time * 0.3;
      },
    ],
  },
};
