import { PALETTE } from '../config/palette';
import type { BuildingId } from '../data/buildings';
import { ShapeBuilder, type Vec3 } from '../render/ShapeBuilder';

/** Telhado de duas águas com a cumeeira no eixo x. */
export function gableRoof(b: ShapeBuilder, width: number, depth: number, top: number, rise: number, colors: [number, number]): void {
  const run = depth / 2 + 0.3;
  const slope = Math.atan2(rise, run);
  const length = Math.hypot(run, rise);
  const rows = 5;
  const tiles = Math.round(width / 0.42);
  const tile = (width + 0.4) / tiles;
  for (const side of [1, -1]) {
    for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows;
      for (let k = 0; k < tiles; k++) {
        // Como na cabana: a sobreposição das fileiras cabe nos dois chanfros.
        b.box([tile - 0.02, 0.12, length / rows + 0.08], colors[(r + k) % 3 === 0 ? 1 : 0], {
          at: [-(width + 0.4) / 2 + tile * (k + 0.5), top + rise * t, side * run * (1 - t)],
          rot: [side * slope, 0, 0],
        }, 0.055);
      }
    }
  }
  for (let i = 0; i < 7; i++) {
    b.box([width - 0.08, rise / 7 + 0.02, depth * (1 - i / 7)], PALETTE.plasterDark, { at: [0, top + (i + 0.5) * (rise / 7) - 0.08, 0] }, 0.01);
  }
  b.cylinder(0.08, 0.08, width + 0.55, PALETTE.woodDark, { at: [0, top + rise + 0.04, 0], rot: [0, 0, Math.PI / 2] });
}

export function walls(b: ShapeBuilder, w: number, h: number, d: number, colors: [number, number], post: number): void {
  const planks = 6;
  b.box([w + 0.2, 0.25, d + 0.2], PALETTE.stone, { at: [0, 0.1, 0] });
  for (let i = 0; i < planks; i++) b.box([w, h / planks + 0.015, d], colors[i % 2]!, { at: [0, 0.2 + (i + 0.5) * (h / planks), 0] });
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box([0.2, h + 0.1, 0.2], post, { at: [x, 0.2 + h / 2, z] });
}

export function fish(b: ShapeBuilder, at: Vec3, color: number, size = 1): void {
  const [x, y, z] = at;
  b.sphere(0.22 * size, color, { at, scale: [1.3, 0.65, 0.35] });
  b.cone(0.14 * size, 0.22 * size, color, { at: [x - 0.34 * size, y, z], rot: [0, 0, -Math.PI / 2], scale: [1, 1, 0.3] }, 4);
}

const CLAY = 0xd9825a;
const CLAY_DARK = 0xa9583a;

const MODELS: Record<BuildingId, (b: ShapeBuilder) => void> = {
  market: (b) => {
    b.box([3.2, 0.2, 2.4], PALETTE.woodLight, { at: [0, 0.1, 0] });
    for (const x of [-1.4, 0, 1.4]) for (const z of [-1, 1]) b.cylinder(0.09, 0.11, 2, PALETTE.woodDark, { at: [x, 1.1, z] });
    gableRoof(b, 3.2, 2.3, 2.1, 0.95, [PALETTE.blue, PALETTE.teal]);
    for (const x of [-0.75, 0.75]) {
      b.box([1.2, 0.7, 0.7], PALETTE.wood, { at: [x, 0.55, 0.7] });
      b.box([1.3, 0.1, 0.85], PALETTE.woodLight, { at: [x, 0.95, 0.7] });
      for (let i = 0; i < 3; i++) fish(b, [x - 0.3 + i * 0.32, 1.1, 0.75], i % 2 ? PALETTE.pink : PALETTE.fish, 0.7);
    }
    fish(b, [0.1, 2.55, 1.35], PALETTE.yellow, 1.4);
  },
  warehouse: (b) => {
    walls(b, 3.2, 1.9, 2.3, [PALETTE.roofDark, PALETTE.red], PALETTE.cream);
    gableRoof(b, 3.2, 2.3, 2.1, 1.05, [PALETTE.woodDark, PALETTE.wood]);
    b.box([1.4, 1.45, 0.1], PALETTE.wood, { at: [0, 0.95, 1.17] });
    for (const rot of [0.77, -0.77]) b.box([0.1, 1.9, 0.05], PALETTE.cream, { at: [0, 0.95, 1.24], rot: [0, 0, rot] }, 0.01);
    for (const x of [-1.25, 1.3]) b.box([0.55, 0.55, 0.55], PALETTE.woodLight, { at: [x, 0.3, 1.55], rot: [0, x, 0] });
    b.cylinder(0.3, 0.3, 0.7, PALETTE.wood, { at: [1.85, 0.35, 0.6] }, 14);
  },
  fishmonger: (b) => {
    walls(b, 2.8, 1.8, 2.1, [PALETTE.white, PALETTE.cream], PALETTE.teal);
    gableRoof(b, 2.8, 2.1, 2, 0.9, [PALETTE.teal, PALETTE.blue]);
    b.box([0.75, 1.3, 0.1], PALETTE.blue, { at: [-0.75, 0.85, 1.07] });
    b.box([1.2, 0.7, 0.08], PALETTE.glass, { at: [0.55, 1.2, 1.07] });
    b.box([1.4, 0.12, 0.45], PALETTE.woodLight, { at: [0.55, 0.78, 1.25] });
    for (let i = 0; i < 5; i++) b.box([0.3, 0.08, 0.6], i % 2 ? PALETTE.white : PALETTE.red, { at: [-0.05 + i * 0.3, 1.72, 1.35], rot: [0.35, 0, 0] });
    for (let i = 0; i < 3; i++) fish(b, [0.15 + i * 0.4, 0.92, 1.3], PALETTE.pink, 0.6);
    b.cylinder(0.45, 0.45, 0.1, PALETTE.woodDark, { at: [1.47, 1.7, 0], rot: [0, 0, Math.PI / 2] }, 18);
    b.sphere(0.24, PALETTE.fish, { at: [1.55, 1.7, 0], scale: [0.3, 0.65, 1.2] });
  },
  cottage: (b) => {
    walls(b, 2.3, 1.55, 1.9, [PALETTE.cream, PALETTE.plaster], PALETTE.wood);
    gableRoof(b, 2.3, 1.9, 1.75, 0.85, [PALETTE.pine, PALETTE.teal]);
    b.box([0.6, 1.1, 0.1], PALETTE.woodDark, { at: [-0.5, 0.75, 0.97] });
    b.box([0.65, 0.55, 0.08], PALETTE.glass, { at: [0.55, 1.05, 0.97] });
    b.box([0.3, 0.7, 0.3], PALETTE.stone, { at: [0.7, 2.55, -0.3] });
    for (const x of [1.45, 1.95]) b.cylinder(0.05, 0.06, 1.1, PALETTE.woodDark, { at: [x, 0.55, 0.6] });
    b.box([0.55, 0.04, 0.04], PALETTE.wood, { at: [1.7, 1.05, 0.6] });
    for (const [x, color] of [[1.57, PALETTE.blue], [1.83, PALETTE.red]] as const) b.box([0.2, 0.32, 0.04], color, { at: [x, 0.86, 0.6] });
  },
  oysters: (b) => {
    b.box([3.2, 0.3, 2.4], PALETTE.stone, { at: [0, 0.12, 0] });
    b.box([2.8, 0.1, 2], PALETTE.glass, { at: [0, 0.3, 0] });
    for (const x of [-1.45, 0, 1.45]) for (const z of [-1.05, 1.05]) b.cylinder(0.08, 0.09, 0.9, PALETTE.woodDark, { at: [x, 0.55, z] });
    for (const z of [-0.6, 0.1, 0.75]) {
      b.cylinder(0.035, 0.035, 2.9, PALETTE.wood, { at: [0, 0.75, z], rot: [0, 0, Math.PI / 2] });
      for (let i = 0; i < 6; i++) b.sphere(0.17, i % 2 ? PALETTE.stoneDark : PALETTE.plasterDark, { at: [-1.1 + i * 0.44, 0.5, z], scale: [1, 0.55, 0.8] });
    }
    b.cylinder(0.28, 0.22, 0.45, PALETTE.woodLight, { at: [1.85, 0.23, 0.7] }, 12);
    b.sphere(0.13, PALETTE.white, { at: [1.85, 0.5, 0.7] });
  },
  inn: (b) => {
    walls(b, 2.9, 2.7, 2.1, [PALETTE.yellow, 0xf8cd6e], PALETTE.white);
    gableRoof(b, 2.9, 2.1, 2.9, 1, [PALETTE.roof, PALETTE.roofDark]);
    b.box([3.1, 0.14, 0.6], PALETTE.wood, { at: [0, 1.6, 1.25] });
    for (let i = 0; i < 8; i++) b.box([0.08, 0.4, 0.08], PALETTE.white, { at: [-1.45 + i * 0.414, 1.85, 1.5] });
    b.box([3.1, 0.08, 0.1], PALETTE.white, { at: [0, 2.08, 1.5] });
    b.box([0.75, 1.25, 0.1], PALETTE.teal, { at: [0, 0.83, 1.07] });
    for (const x of [-0.95, 0.95]) for (const y of [0.95, 2.3]) b.box([0.55, 0.55, 0.08], PALETTE.glass, { at: [x, y, 1.07] });
    b.box([0.55, 0.55, 0.08], PALETTE.glass, { at: [0, 2.3, 1.07] });
  },
  kitchen: (b) => {
    walls(b, 2.5, 1.75, 2, [PALETTE.cream, PALETTE.white], CLAY_DARK);
    gableRoof(b, 2.5, 2, 1.95, 1, [0xf2b63f, 0xdb9230]);
    b.box([0.6, 1.2, 0.1], PALETTE.teal, { at: [-0.85, 0.8, 1.02] });
    // Janelão aberto, com as panelas penduradas na viga.
    b.box([1.5, 0.85, 0.06], PALETTE.woodDark, { at: [0.35, 1.3, 1.01] });
    b.box([1.62, 0.1, 0.14], PALETTE.wood, { at: [0.35, 1.74, 1.1] });
    for (const [x, r, color] of [[-0.15, 0.16, PALETTE.iron], [0.3, 0.19, 0xd98247], [0.78, 0.15, PALETTE.stone]] as const) {
      b.box([0.035, 0.24, 0.03], PALETTE.stoneDark, { at: [x, 1.62, 1.12] }, 0);
      b.cylinder(r, r * 0.9, 0.07, color, { at: [x, 1.5 - r, 1.13], rot: [Math.PI / 2, 0, 0] }, 12);
    }
    // Balcão com toalha listrada, tomates e uma travessa de peixe.
    b.box([1.6, 0.1, 0.62], PALETTE.woodLight, { at: [0.35, 0.86, 1.3] });
    for (const x of [-0.35, 1.05]) b.box([0.1, 0.8, 0.1], PALETTE.woodDark, { at: [x, 0.42, 1.5] });
    for (let i = 0; i < 7; i++) {
      const at = -0.31 + i * 0.22;
      b.box([0.22, 0.04, 0.6], i % 2 ? PALETTE.white : PALETTE.red, { at: [at, 0.92, 1.33] }, 0);
      b.box([0.22, 0.34, 0.04], i % 2 ? PALETTE.white : PALETTE.red, { at: [at, 0.76, 1.63] }, 0);
    }
    b.cylinder(0.24, 0.18, 0.07, PALETTE.white, { at: [0.05, 0.97, 1.36] }, 12);
    fish(b, [0.08, 1.05, 1.36], PALETTE.fish, 0.75);
    for (const [x, z] of [[0.68, 1.28], [0.86, 1.4], [0.7, 1.48]] as const) b.sphere(0.1, PALETTE.red, { at: [x, 1.02, z] });
    // Forno de barro com a chaminé e a brasa acesa.
    b.box([1.1, 0.5, 1.2], PALETTE.stone, { at: [1.85, 0.25, 0.1] }, 0.1);
    b.box([1.2, 0.1, 1.3], PALETTE.stoneDark, { at: [1.85, 0.53, 0.1] });
    b.blob(0.62, CLAY, { at: [1.85, 0.72, 0.05], scale: [0.9, 1, 0.95] }, 0.03);
    b.cylinder(0.25, 0.25, 0.14, CLAY_DARK, { at: [1.85, 0.78, 0.6], rot: [Math.PI / 2, 0, 0] }, 14);
    b.cylinder(0.18, 0.18, 0.02, 0x3a2018, { at: [1.85, 0.78, 0.68], rot: [Math.PI / 2, 0, 0] }, 14);
    b.sphere(0.1, 0xff9a3c, { at: [1.85, 0.67, 0.67], scale: [1.3, 0.6, 0.4] });
    b.cylinder(0.17, 0.22, 1.5, CLAY, { at: [1.85, 1.9, -0.15] }, 10);
    b.cylinder(0.25, 0.25, 0.12, CLAY_DARK, { at: [1.85, 2.66, -0.15] }, 10);
    // Panelão no fogo de chão.
    b.cylinder(0.4, 0.32, 0.42, PALETTE.iron, { at: [-1.75, 0.48, 1.05] }, 14);
    b.torus(0.4, 0.05, PALETTE.stoneDark, { at: [-1.75, 0.7, 1.05], rot: [Math.PI / 2, 0, 0] });
    b.cylinder(0.36, 0.36, 0.04, 0xf08a3c, { at: [-1.75, 0.69, 1.05] }, 14);
    for (const [x, z] of [[-0.13, 0.05], [0.12, 0.1], [0.02, -0.14]] as const) b.sphere(0.07, x < 0 ? PALETTE.leafLight : PALETTE.red, { at: [-1.75 + x, 0.72, 1.05 + z] });
    b.cylinder(0.025, 0.025, 0.7, PALETTE.woodLight, { at: [-1.6, 0.98, 0.95], rot: [0.25, 0, -0.35] }, 6);
    for (let i = 0; i < 4; i++) b.cylinder(0.06, 0.06, 0.75, PALETTE.woodDark, { at: [-1.75, 0.1, 1.05], rot: [Math.PI / 2, 0, i * 0.79 + 0.3] }, 6);
  },
  smokehouse: (b) => {
    for (let row = 0; row < 6; row++) {
      for (let i = -2; i <= 2; i++) {
        const tone = (row + i + 8) % 3 === 0 ? PALETTE.stoneDark : PALETTE.stone;
        for (const z of [-0.9, 0.9]) b.box([0.5, 0.32, 0.3], tone, { at: [i * 0.48 + (row % 2) * 0.1, 0.17 + row * 0.32, z] }, 0.1);
      }
      for (let k = -1; k <= 1; k++) {
        for (const x of [-1.15, 1.15]) b.box([0.3, 0.32, 0.55], PALETTE.stone, { at: [x, 0.17 + row * 0.32, k * 0.53] }, 0.1);
      }
    }
    gableRoof(b, 2.4, 2, 1.95, 1.1, [PALETTE.iron, PALETTE.stoneDark]);
    b.box([0.8, 1.3, 0.12], PALETTE.woodDark, { at: [-0.35, 0.66, 1.07] });
    b.box([0.45, 1.2, 0.45], PALETTE.stoneDark, { at: [0.7, 2.9, -0.3] });
    b.box([0.6, 0.15, 0.6], PALETTE.iron, { at: [0.7, 3.55, -0.3] });
    for (const x of [1.55, 2.35]) b.cylinder(0.06, 0.07, 1.4, PALETTE.woodDark, { at: [x, 0.7, 0.8] });
    b.cylinder(0.04, 0.04, 1, PALETTE.wood, { at: [1.95, 1.35, 0.8], rot: [0, 0, Math.PI / 2] });
    for (const x of [1.7, 1.95, 2.2]) b.sphere(0.16, PALETTE.wood, { at: [x, 1.05, 0.8], scale: [0.45, 1.5, 0.3] });
  },
};

export function createBuildingModel(id: BuildingId) {
  const builder = new ShapeBuilder();
  MODELS[id](builder);
  return builder.build(id);
}

export function createConstructionSite() {
  const b = new ShapeBuilder().box([3, 0.14, 2.3], PALETTE.path, { at: [0, 0.07, 0] });
  for (const x of [-1.3, 0, 1.3]) for (const z of [-0.9, 0.9]) b.cylinder(0.07, 0.08, 1.8, PALETTE.woodLight, { at: [x, 0.9, z] });
  for (const z of [-0.9, 0.9]) for (const y of [0.9, 1.7]) b.box([2.8, 0.09, 0.14], PALETTE.wood, { at: [0, y, z] });
  for (let i = 0; i < 4; i++) b.box([1.5, 0.1, 0.22], PALETTE.woodDark, { at: [-0.5, 0.2 + i * 0.1, 0.2 + (i % 2) * 0.12], rot: [0, 0.3, 0] });
  for (let i = 0; i < 6; i++) b.box([0.34, 0.24, 0.26], PALETTE.stone, { at: [0.7 + (i % 3) * 0.3, 0.25 + Math.floor(i / 3) * 0.24, -0.3] });
  return b.build('site');
}

export function createLotSign() {
  return new ShapeBuilder()
    .cylinder(0.06, 0.07, 0.8, PALETTE.woodDark, { at: [0, 0.4, 0] })
    .box([0.85, 0.45, 0.08], PALETTE.woodLight, { at: [0, 0.85, 0] })
    .box([0.55, 0.06, 0.03], PALETTE.woodDark, { at: [0, 0.93, 0.05] }, 0.01)
    .box([0.4, 0.06, 0.03], PALETTE.woodDark, { at: [0, 0.78, 0.05] }, 0.01)
    .build('lot-sign');
}
