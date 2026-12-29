import { PALETTE } from '../config/palette';
import { ShapeBuilder } from '../render/ShapeBuilder';
import type { Entity } from './Entity';

/** Barraca de peixes. Decorativa nesta etapa; futura sede do mercado. */
export function createStall(): Entity {
  const b = new ShapeBuilder();
  for (const x of [-1.3, 1.3]) {
    for (const z of [-0.75, 0.75]) b.cylinder(0.08, 0.1, 2.1, PALETTE.woodDark, { at: [x, 1.05, z] });
  }
  b.box([2.7, 0.75, 0.9], PALETTE.wood, { at: [0, 0.5, 0.45] });
  for (let i = -4; i <= 4; i++) b.box([0.04, 0.7, 0.04], PALETTE.woodDark, { at: [i * 0.3, 0.5, 0.92] }, 0.01);
  b.box([2.95, 0.12, 1.15], PALETTE.woodLight, { at: [0, 0.92, 0.45] });
  // Toldo listrado com franja
  for (let i = 0; i < 8; i++) {
    const x = -1.4 + i * 0.4;
    const color = i % 2 ? PALETTE.cream : PALETTE.teal;
    b.box([0.4, 0.1, 2.1], color, { at: [x, 2.18, 0.05], rot: [0.2, 0, 0] });
    b.cylinder(0.2, 0.2, 0.08, color, { at: [x, 1.95, 1.08], rot: [Math.PI / 2, 0, 0] }, 14);
  }
  // Peixes expostos no gelo
  b.box([2.3, 0.08, 0.75], PALETTE.glass, { at: [0, 1.01, 0.5] });
  for (let i = 0; i < 5; i++) {
    const x = -0.9 + i * 0.45;
    const color = i % 2 ? PALETTE.fish : PALETTE.pink;
    b.sphere(0.2, color, { at: [x, 1.11, 0.5], scale: [0.55, 0.45, 1.3] });
    b.cone(0.11, 0.2, color, { at: [x, 1.11, 0.16], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.4] }, 4);
  }
  return { object: b.build('stall') };
}
