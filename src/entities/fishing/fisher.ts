import { Group, MathUtils, Object3D } from 'three';
import { PALETTE } from '../../config/palette';
import { ShapeBuilder } from '../../render/ShapeBuilder';

const SKIN = 0xf2c29b;

export interface Fisher {
  object: Object3D;
  /** `ready` 0 é a vara no ombro, 1 é a vara apontada para a água. */
  pose(ready: number, time: number): void;
}

/** Quem pesca, visto de fora: aparece no cais ou na proa até a câmera entrar nos olhos. As mangas são as mesmas da primeira pessoa. */
export function createFisher(): Fisher {
  const object = new Group();
  object.name = 'fisher';
  object.visible = false;
  // O barco balança por YXZ, e quem está nele acompanha.
  object.rotation.order = 'YXZ';
  const body = new ShapeBuilder()
    .capsule(0.22, 0.3, PALETTE.teal, { at: [0, 0.72, 0] })
    .sphere(0.25, SKIN, { at: [0, 1.28, 0] })
    .sphere(0.27, 0x6b4430, { at: [0, 1.34, -0.05], scale: [1, 0.92, 1] })
    .sphere(0.032, 0x2d2019, { at: [-0.09, 1.27, 0.235] })
    .sphere(0.032, 0x2d2019, { at: [0.09, 1.27, 0.235] })
    // Chapéu de palha, com fita vermelha.
    .cylinder(0.38, 0.41, 0.045, 0xe9c877, { at: [0, 1.49, 0] }, 18)
    .cylinder(0.225, 0.235, 0.06, PALETTE.red, { at: [0, 1.54, 0] }, 16)
    .cylinder(0.17, 0.225, 0.14, 0xe9c877, { at: [0, 1.63, 0] }, 16);
  for (const s of [-1, 1]) body.capsule(0.08, 0.34, PALETTE.woodDark, { at: [s * 0.12, 0.25, 0] });
  // Braços e vara giram juntos, na altura do peito.
  const arms = new ShapeBuilder();
  for (const s of [-1, 1]) {
    arms.capsule(0.072, 0.26, PALETTE.teal, { at: [s * 0.2, -0.05, 0.17], rot: [Math.PI / 2 - 0.35, 0, s * 0.45] });
    arms.sphere(0.075, SKIN, { at: [s * 0.075, -0.02, 0.36 + s * 0.05] });
  }
  arms.cylinder(0.012, 0.024, 2, PALETTE.woodDark, { at: [0, 0.78, 0.62], rot: [0.32, 0, 0] }, 7);
  arms.cylinder(0.05, 0.05, 0.06, PALETTE.yellow, { at: [0, 0.04, 0.44], rot: [0, 0, Math.PI / 2] }, 12);
  const reach = new Group();
  reach.position.y = 0.92;
  reach.add(arms.build('fisher-arms'));
  object.add(body.build('fisher-body'), reach);
  return {
    object,
    pose(ready, time) {
      reach.rotation.x = MathUtils.lerp(-0.42, 0.42, ready) + Math.sin(time * 1.7) * 0.025;
      reach.position.y = 0.92 + Math.sin(time * 1.7) * 0.008;
    },
  };
}
