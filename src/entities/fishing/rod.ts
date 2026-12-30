import { Group, MathUtils, Object3D, Vector3 } from 'three';
import { PALETTE } from '../../config/palette';
import { ShapeBuilder } from '../../render/ShapeBuilder';

const [JOINTS, STEP] = [7, 0.27];
const SKIN = 0xf2c29b;
const SLEEVE = PALETTE.teal;
/** Ombros, a partir da mão no cabo: o direito e o esquerdo. */
const SHOULDERS = [new Vector3(0.24, -0.62, 0.7), new Vector3(-0.62, -0.66, 0.7)];

export interface RodPose {
  /** Radianos: 0 aponta para a frente, π/2 para o céu. */
  pitch: number;
  /** Positivo leva a ponta para a direita. */
  yaw: number;
  /** Quanto a linha entorta a vara para baixo, no total. */
  bend: number;
}

export interface Rod {
  object: Group;
  pose(next: RodPose, dt: number, stiffness: number): void;
  tip(out: Vector3): Vector3;
  /** Gira a manivela, em voltas por segundo. */
  reel(speed: number): void;
  /** `raised` de 0 a 1: as mãos sobem de baixo da vista, com o embalo do corpo. */
  fit(aspect: number, raised: number): void;
}

/** A vara nas mãos de quem pesca, presa à câmera. A vara é uma corrente de gomos, para envergar de verdade. */
export function createRod(): Rod {
  const object = new Group();
  object.name = 'rod';
  const grip = new Group();
  object.add(grip);

  const handle = new ShapeBuilder()
    .cylinder(0.026, 0.03, 0.46, PALETTE.woodLight, { at: [0, -0.05, 0] }, 10)
    .cylinder(0.032, 0.032, 0.03, PALETTE.red, { at: [0, 0.19, 0] }, 10)
    .cylinder(0.034, 0.03, 0.03, PALETTE.woodDark, { at: [0, -0.28, 0] }, 10)
    // Molinete embaixo da vara.
    .cylinder(0.055, 0.055, 0.075, PALETTE.iron, { at: [0, 0.07, 0.085], rot: [0, 0, Math.PI / 2] }, 14)
    .cylinder(0.062, 0.062, 0.012, PALETTE.yellow, { at: [0.042, 0.07, 0.085], rot: [0, 0, Math.PI / 2] }, 14)
    .cylinder(0.062, 0.062, 0.012, PALETTE.yellow, { at: [-0.042, 0.07, 0.085], rot: [0, 0, Math.PI / 2] }, 14)
    .build('handle');
  // Duas mãos: a direita no cabo, a esquerda na manivela.
  const right = new ShapeBuilder()
    .sphere(0.066, SKIN, { at: [0.012, -0.03, 0.02], scale: [0.95, 1.1, 1.05] })
    .capsule(0.02, 0.05, SKIN, { at: [-0.03, 0.02, -0.035], rot: [0.2, 0, 0.9] })
    .build('right-hand');
  const crank = new Group();
  crank.position.set(-0.06, 0.07, 0.085);
  crank.add(
    new ShapeBuilder()
      .box([0.012, 0.13, 0.018], PALETTE.iron, { at: [0, 0.055, 0] })
      .cylinder(0.014, 0.014, 0.05, PALETTE.woodDark, { at: [-0.03, 0.11, 0], rot: [0, 0, Math.PI / 2] }, 8)
      .build('crank'),
  );
  const left = new Group();
  left.add(
    new ShapeBuilder()
      .sphere(0.06, SKIN, { scale: [1.05, 0.95, 1] })
      .build('left-hand'),
  );
  grip.add(handle, right, crank, left);
  // Os braços saem de baixo da vista até as mãos, qualquer que seja a posição da vara.
  const arms = [right, left].map((hand) => {
    const arm = new ShapeBuilder()
      .cylinder(0.062, 0.1, 0.8, SLEEVE, { at: [0, -0.5, 0] }, 14)
      .torus(0.06, 0.017, PALETTE.cream, { at: [0, -0.1, 0], rot: [Math.PI / 2, 0, 0] })
      .cylinder(0.036, 0.044, 0.14, SKIN, { at: [0, -0.05, 0] }, 10)
      .build('arm');
    object.add(arm);
    return { hand, arm };
  });
  const [wrist, along, up] = [new Vector3(), new Vector3(), new Vector3(0, 1, 0)];

  const joints: Object3D[] = [];
  let parent: Object3D = grip;
  for (let i = 0; i < JOINTS; i++) {
    const joint = new Object3D();
    joint.position.y = i ? STEP : 0.17;
    const [r0, r1] = [0.021 - i * 0.0026, 0.021 - (i + 1) * 0.0026];
    const part = new ShapeBuilder().cylinder(Math.max(0.0035, r1), r0, STEP + 0.012, i % 3 === 2 ? PALETTE.red : PALETTE.woodDark, { at: [0, STEP / 2, 0] }, 7);
    // Passadores por onde a linha corre.
    part.torus(0.017 - i * 0.0013, 0.0035, PALETTE.iron, { at: [0, STEP - 0.01, 0.018], rot: [Math.PI / 2, 0, 0] });
    joint.add(part.build('segment'));
    parent.add(joint);
    joints.push(joint);
    parent = joint;
  }
  const end = new Object3D();
  end.position.set(0, STEP, 0.018);
  parent.add(end);
  object.traverse((o) => {
    o.castShadow = o.receiveShadow = false;
    // Sempre à vista: nada de sumir quando a câmera calcula errado o que está colado nela.
    o.frustumCulled = false;
  });

  const now: RodPose = { pitch: 0.7, yaw: 0, bend: 0 };
  let turning = 0;
  let turned = 0;
  return {
    object,
    fit(aspect, raised) {
      // Em tela em pé, as mãos vêm mais para o meio.
      const narrow = MathUtils.clamp((1.3 - aspect) / 0.8, 0, 1);
      object.position.set(MathUtils.lerp(0.44, 0.23, narrow), MathUtils.lerp(-0.46, -0.66, narrow), MathUtils.lerp(-0.95, -1, narrow));
      // Passa um pouco do lugar e volta.
      const k = raised - 1;
      object.position.y -= 0.85 * (1 - (1 + 2.3 * k ** 3 + 1.3 * k ** 2));
    },
    pose(next, dt, stiffness) {
      now.pitch = MathUtils.damp(now.pitch, next.pitch, stiffness, dt);
      now.yaw = MathUtils.damp(now.yaw, next.yaw, stiffness, dt);
      now.bend = MathUtils.damp(now.bend, next.bend, stiffness * 1.4, dt);
      grip.rotation.set(now.pitch - Math.PI / 2, 0, 0);
      object.rotation.set(0, 0.1 - now.yaw, 0);
      // Entorta mais perto da ponta, como vara de verdade.
      joints.forEach((joint, i) => (joint.rotation.x = -now.bend * 0.8 * ((i + 2) / ((JOINTS * (JOINTS + 3)) / 2))));
      turned += turning * dt * Math.PI * 2;
      crank.rotation.x = turned;
      const [y, z] = [Math.cos(turned) * 0.11, Math.sin(turned) * 0.11];
      left.position.set(crank.position.x - 0.045, crank.position.y + y, crank.position.z + z);
      arms.forEach(({ hand, arm }, i) => {
        grip.updateMatrix();
        wrist.copy(hand.position).applyMatrix4(grip.matrix);
        if (!i) wrist.add(along.set(0.012, -0.03, 0.02).applyQuaternion(grip.quaternion));
        arm.position.copy(wrist);
        arm.quaternion.setFromUnitVectors(up, along.copy(wrist).sub(SHOULDERS[i]!).normalize());
      });
    },
    reel(speed) {
      turning = speed;
    },
    tip: (out) => end.getWorldPosition(out),
  };
}
