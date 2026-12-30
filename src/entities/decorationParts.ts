import { CatmullRomCurve3, CylinderGeometry, LatheGeometry, SphereGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { PALETTE } from '../config/palette';
import type { PartOptions, ShapeBuilder, Vec3 } from '../render/ShapeBuilder';

export const TAU = Math.PI * 2;

/** Esfera com as divisões escolhidas: 8 × 5 gasta 64 triângulos. */
export const orb = (b: ShapeBuilder, radius: number, color: number, o: PartOptions = {}, w = 8, h = 5): ShapeBuilder =>
  b.add(new SphereGeometry(radius, w, h), color, o);

/** Copa ou moita de 80 triângulos. */
export const puff = (b: ShapeBuilder, radius: number, color: number, at: Vec3, scale?: Vec3): ShapeBuilder => b.blob(radius, color, { at, scale }, 0.12, 1);

/** Moitinha de 20 triângulos. */
export const tuft = (b: ShapeBuilder, radius: number, color: number, at: Vec3, scale?: Vec3): ShapeBuilder => b.blob(radius, color, { at, scale }, 0, 0);

/** Margarida de 34 triângulos. */
export function flower(b: ShapeBuilder, [x, y, z]: Vec3, radius: number, color: number, tilt: Vec3 = [0.25, 0, 0]): void {
  b.group({ at: [x, y, z], rot: tilt }, () => {
    orb(b, radius, color, { scale: [1, 0.5, 1] }, 6, 3);
    orb(b, radius * 0.45, color === PALETTE.yellow ? PALETTE.white : PALETTE.yellow, { at: [0, radius * 0.38, 0] }, 5, 2);
  });
}

/** Peça torneada: pontos [raio, altura], de baixo para cima. */
export const lathe = (b: ShapeBuilder, color: number, points: readonly (readonly [number, number])[], sides = 14, o: PartOptions = {}): ShapeBuilder =>
  b.add(new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), sides), color, o);

/** Toldo redondo em gomos de cores alternadas: anéis [raio, altura], do topo para a beira. */
export function gores(b: ShapeBuilder, rings: readonly (readonly [number, number])[], sides: number, colors: readonly number[]): void {
  for (let i = 0; i < sides; i++) {
    for (let k = 1; k < rings.length; k++) {
      const [[r0, y0], [r1, y1]] = [rings[k - 1]!, rings[k]!];
      b.add(new CylinderGeometry(r0, r1, y0 - y1, 1, 1, true, (i / sides) * TAU, TAU / sides), colors[i % colors.length]!, { at: [0, (y0 + y1) / 2, 0] });
    }
  }
}

/** Tubo que passa pelos pontos e muda de grossura: caudas, braços, troncos, jatos. */
export function tube(b: ShapeBuilder, points: readonly Vec3[], radii: readonly number[], color: number, segments = 8, sides = 6): void {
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

export const around = (count: number, draw: (angle: number, index: number) => void, turn = 0): void => {
  for (let i = 0; i < count; i++) draw(turn + (i / count) * TAU, i);
};
