import { Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { PALETTE } from '../config/palette';
import { LAYOUT } from '../config/world';
import { ShapeBuilder } from '../render/ShapeBuilder';
import { terrainHeight } from '../world/terrain';
import type { Entity } from './Entity';

export function createLighthouse(): Entity {
  const { u, v } = LAYOUT.lighthouse;
  const b = new ShapeBuilder();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    b.blob(0.65, i % 2 ? PALETTE.stone : PALETTE.stoneDark, { at: [Math.cos(a) * 1.5, -0.3, Math.sin(a) * 1.5], scale: [1, 0.7, 1] }, 0.2);
  }
  const bands = 4;
  for (let i = 0; i < bands; i++) {
    const r0 = 0.75 - i * 0.08;
    b.cylinder(r0 - 0.08, r0, 0.7, i % 2 ? PALETTE.red : PALETTE.white, { at: [0, 0.35 + i * 0.7, 0] }, 16);
  }
  b.cylinder(0.65, 0.65, 0.12, PALETTE.iron, { at: [0, 2.86, 0] }, 16);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.cylinder(0.03, 0.03, 0.5, PALETTE.iron, { at: [Math.cos(a) * 0.36, 3.15, Math.sin(a) * 0.36] }, 6);
  }
  b.cone(0.58, 0.55, PALETTE.roofDark, { at: [0, 3.68, 0] }, 16);
  b.box([0.32, 0.55, 0.1], PALETTE.woodDark, { at: [0, 0.3, 0.72] });

  const group = new Group();
  const light = new Mesh(new SphereGeometry(0.25, 14, 10), new MeshBasicMaterial({ color: 0xffe9a0 }));
  light.position.y = 3.15;
  group.add(b.build('lighthouse'), light);
  group.position.set(u, terrainHeight(u, v) - 0.1, v);
  return {
    object: group,
    update: (_dt, time) => light.scale.setScalar(1 + Math.sin(time * 2.2) * 0.12),
  };
}
