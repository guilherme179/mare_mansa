import { Group } from 'three';
import { PALETTE } from '../config/palette';
import { ShapeBuilder } from '../render/ShapeBuilder';
import type { Entity } from './Entity';

const FLOCK = [
  { u: 2, v: 2, radius: 6, height: 9, speed: 0.28, phase: 0 },
  { u: 2, v: 2, radius: 7, height: 9.7, speed: 0.28, phase: 0.55 },
  { u: -8, v: -9, radius: 4, height: 8.5, speed: -0.35, phase: 3 },
];

export function createSeagulls(): Entity {
  const group = new Group();
  const gulls = FLOCK.map((path) => {
    const gull = new Group();
    gull.scale.setScalar(0.75);
    const body = new ShapeBuilder()
      .sphere(0.16, PALETTE.white, { scale: [0.8, 0.75, 1.7] })
      .sphere(0.1, PALETTE.white, { at: [0, 0.08, 0.27] })
      .cone(0.04, 0.14, PALETTE.yellow, { at: [0, 0.06, 0.41], rot: [Math.PI / 2, 0, 0] }, 6)
      .build('gull');
    const wings = [-1, 1].map((side) => {
      const wing = new ShapeBuilder()
        .box([0.55, 0.035, 0.24], PALETTE.white, { at: [side * 0.33, 0, 0] })
        .box([0.18, 0.04, 0.18], PALETTE.iron, { at: [side * 0.66, 0, -0.02] })
        .build('wing');
      gull.add(wing);
      return { wing, side };
    });
    gull.add(body);
    group.add(gull);
    return { gull, wings, path };
  });
  return {
    object: group,
    update: (_dt, time) => {
      for (const { gull, wings, path } of gulls) {
        const a = time * path.speed + path.phase;
        gull.position.set(path.u + Math.cos(a) * path.radius, path.height + Math.sin(a * 3) * 0.3, path.v + Math.sin(a) * path.radius);
        gull.rotation.y = path.speed > 0 ? -a : Math.PI - a;
        const flap = Math.sin(time * 7 + path.phase * 4) * 0.45;
        for (const { wing, side } of wings) wing.rotation.z = flap * side;
      }
    },
  };
}
