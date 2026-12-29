import { Group } from 'three';
import { PALETTE } from '../config/palette';
import { ShapeBuilder } from '../render/ShapeBuilder';
import type { Entity } from './Entity';

const SPOTS = [
  { u: -9, v: 9, period: 7, phase: 0 },
  { u: 10, v: 11, period: 11, phase: 4 },
  { u: -16, v: 6, period: 9, phase: 2 },
];

/** Peixes pulando de vez em quando (GDD, seção 9.2). */
export function createJumpingFish(): Entity {
  const group = new Group();
  const items = SPOTS.map((spot) => {
    const mesh = new ShapeBuilder()
      .sphere(0.22, PALETTE.fish, { scale: [0.5, 0.65, 1.5] })
      .cone(0.16, 0.25, PALETTE.blue, { at: [0, 0, -0.42], rot: [Math.PI / 2, 0, 0], scale: [0.3, 1, 1] }, 4)
      .build('jumper');
    mesh.visible = false;
    group.add(mesh);
    return { mesh, ...spot };
  });
  return {
    object: group,
    update: (_dt, time) => {
      for (const { mesh, u, v, period, phase } of items) {
        const t = (time + phase) % period;
        mesh.visible = t < 0.9;
        const k = t / 0.9;
        mesh.position.set(u + k * 1.4, Math.sin(k * Math.PI) * 1.2 - 0.2, v);
        mesh.rotation.set((k - 0.5) * 2, Math.PI / 2, 0);
      }
    },
  };
}
