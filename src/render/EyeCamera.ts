import { Group, MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { CAMERA } from '../config/camera';
import type { FishingSpot } from '../config/seaSpots';

/** O enquadramento da vila, de onde a câmera sai e para onde volta. */
export interface VillageView {
  position: Vector3;
  target: Vector3;
  /** Altura visível no centro, em unidades de mundo. */
  height: number;
}

const { eyes: EYES } = CAMERA;

/** (u, v) do plano da vila para o mundo. */
export function toWorld(u: number, y: number, v: number, out = new Vector3()): Vector3 {
  const [cos, sin] = [Math.cos(CAMERA.azimuth), Math.sin(CAMERA.azimuth)];
  return out.set(u * cos + v * sin, y, -u * sin + v * cos);
}

/**
 * Câmera em primeira pessoa. Entra e sai em um voo só: de longe e com lente fechada ela enxerga
 * igual à câmera isométrica, e a lente abre enquanto ela desce até os olhos de quem pesca.
 */
export class EyeCamera {
  readonly camera = new PerspectiveCamera(EYES.fov.wide, 1, 0.08, 700);
  /** O que fica na mão de quem pesca, preso à vista. */
  readonly hands = new Group();
  private spot: FishingSpot | null = null;
  private flight = 0;
  private goal = 0;
  private time = 0;
  /** Altura extra do lugar, como a do barco na onda. */
  lift: (time: number) => number = () => 0;
  /** Para onde os olhos acompanham, em radianos em volta do rumo do lance. */
  private glance = { yaw: 0, pitch: 0, zoom: 0 };
  private glanceGoal = { yaw: 0, pitch: 0, zoom: 0 };

  constructor() {
    this.camera.add(this.hands);
    this.camera.name = 'eye';
  }

  /** 0 na vila, 1 nos olhos de quem pesca. */
  get blend(): number {
    return MathUtils.smootherstep(this.flight, 0, 1);
  }

  get active(): boolean {
    return this.flight > 0 || this.goal > 0;
  }

  enter(spot: FishingSpot, instant = false): void {
    this.spot = spot;
    this.goal = 1;
    if (instant) this.flight = 1;
  }

  leave(instant = false): void {
    this.goal = 0;
    if (instant) this.flight = 0;
    this.look(0, 0, 0);
  }

  /** `yaw` positivo olha para a direita; `zoom` de 0 a 1 fecha um pouco a lente. */
  look(yaw: number, pitch: number, zoom: number): void {
    this.glanceGoal = { yaw, pitch, zoom };
  }

  resize(width: number, height: number): void {
    this.camera.aspect = Math.max(1, width) / Math.max(1, height);
  }

  update(dt: number, village: VillageView): void {
    this.time += dt;
    this.flight = MathUtils.clamp(this.flight + Math.sign(this.goal - this.flight) * (dt / EYES.seconds), 0, 1);
    if (this.goal === 1 && this.flight > 1 - 1e-6) this.flight = 1;
    for (const key of ['yaw', 'pitch', 'zoom'] as const) this.glance[key] = MathUtils.damp(this.glance[key], this.glanceGoal[key], 5, dt);
    if (!this.spot || !this.active) return;
    const t = this.blend;
    const { camera, spot } = this;
    // Em tela em pé, a lente abre na vertical para caber a água dos dois lados.
    const upright = MathUtils.clamp((1.2 - camera.aspect) / 0.7, 0, 1);
    const fov = MathUtils.lerp(EYES.fov.wide, EYES.fov.tall, upright) * (1 - this.glance.zoom * 0.12);
    const pitch = MathUtils.lerp(EYES.pitch.wide, EYES.pitch.tall, upright) + this.glance.pitch;

    const eye = toWorld(spot.eye[0], spot.eye[1] + this.lift(this.time) + Math.sin(this.time * 1.3) * 0.015, spot.eye[2], EYE);
    const heading = spot.heading - this.glance.yaw;
    const reach = EYES.focus;
    toWorld(spot.eye[0] + Math.sin(heading) * reach * Math.cos(pitch), 0, spot.eye[2] + Math.cos(heading) * reach * Math.cos(pitch), LOOK);
    LOOK.y = eye.y + Math.sin(pitch) * reach;

    if (t >= 1) camera.position.copy(eye);
    else {
      // Entre as duas vistas, o voo gira e se aproxima por igual, sem cortar caminho por dentro das coisas.
      const from = polar(FROM.copy(village.position).sub(village.target));
      const to = polar(TO.copy(eye).sub(LOOK));
      const distance = Math.exp(MathUtils.lerp(Math.log(from.distance), Math.log(to.distance), t));
      const turn = Math.atan2(Math.sin(to.azimuth - from.azimuth), Math.cos(to.azimuth - from.azimuth));
      const azimuth = from.azimuth + turn * t;
      const elevation = MathUtils.lerp(from.elevation, to.elevation, t);
      LOOK.lerpVectors(village.target, LOOK, t);
      camera.position.set(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation)).multiplyScalar(distance).add(LOOK);
      camera.fov = lens(Math.exp(MathUtils.lerp(Math.log(village.height), Math.log(seen(fov, to.distance)), t)), distance);
    }
    if (t >= 1) camera.fov = fov;
    camera.lookAt(LOOK);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    this.hands.visible = t > 0.75;
  }
}

const [EYE, LOOK, FROM, TO] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const seen = (fov: number, distance: number): number => 2 * distance * Math.tan(MathUtils.degToRad(fov / 2));
const lens = (height: number, distance: number): number => MathUtils.radToDeg(2 * Math.atan(height / 2 / distance));
const polar = (v: Vector3): { distance: number; azimuth: number; elevation: number } => {
  const distance = v.length();
  return { distance, azimuth: Math.atan2(v.x, v.z), elevation: Math.asin(v.y / distance) };
};
