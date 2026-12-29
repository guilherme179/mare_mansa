import { PALETTE } from '../config/palette';
import { LAYOUT } from '../config/world';
import { createRandom } from '../core/random';
import { ShapeBuilder } from '../render/ShapeBuilder';
import type { Entity } from './Entity';

export function createDock(): Entity {
  const { u, startV, length, width, deckHeight } = LAYOUT.dock;
  const random = createRandom(11);
  const tones = [PALETTE.wood, PALETTE.woodLight, PALETTE.wood];
  const b = new ShapeBuilder();

  const plank = 0.36;
  for (let i = 0; i * plank < length; i++) {
    b.box([width + random() * 0.14, 0.13, plank - 0.04], tones[i % 3]!, {
      at: [u + (random() - 0.5) * 0.06, deckHeight, startV + i * plank],
      rot: [0, (random() - 0.5) * 0.03, 0],
    }, 0.04);
  }
  // Plataforma em T na ponta
  const endV = startV + length;
  for (let i = 0; i < 7; i++) {
    b.box([plank - 0.04, 0.13, 2.1], tones[i % 3]!, { at: [u - 1.1 + i * plank, deckHeight + 0.01, endV + 0.8] }, 0.04);
  }
  const post = (x: number, z: number, above: number): void => {
    b.cylinder(0.14, 0.16, 2.4 + above, PALETTE.woodDark, { at: [x, deckHeight - 1.2 + above / 2, z] });
    b.cylinder(0.17, 0.17, 0.07, PALETTE.woodLight, { at: [x, deckHeight + above + 0.02, z] });
    if (above > 0.4) b.torus(0.155, 0.035, PALETTE.rope, { at: [x, deckHeight + 0.3, z], rot: [Math.PI / 2, 0, 0] });
  };
  for (let v = startV + 1; v < endV; v += 2.2) {
    post(u - width / 2, v, 0.55);
    post(u + width / 2, v, 0.55);
  }
  post(u - 1.25, endV + 1.8, 0.7);
  post(u + 1.25, endV + 1.8, 0.7);
  post(u + 1.25, endV - 0.1, 0.55);

  // Carretel de corda e balde na ponta
  b.torus(0.25, 0.08, PALETTE.rope, { at: [u - 0.6, deckHeight + 0.14, endV + 1.1], rot: [Math.PI / 2, 0, 0] });
  b.cylinder(0.22, 0.17, 0.34, PALETTE.blue, { at: [u - 0.75, deckHeight + 0.23, endV + 0.2] });
  return { object: b.build('dock') };
}
