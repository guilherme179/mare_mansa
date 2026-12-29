import { Group, Mesh, MeshBasicMaterial, RingGeometry, Vector3, BufferGeometry, Line, LineBasicMaterial } from 'three';
import { PALETTE } from '../config/palette';
import { LAYOUT } from '../config/world';
import { ShapeBuilder } from '../render/ShapeBuilder';
import { waveHeight } from '../world/waves';
import type { Entity } from './Entity';

export type BobberMode = 'hidden' | 'waiting' | 'bite' | 'reeling';

export interface BobberEntity extends Entity {
  setMode(mode: BobberMode, progress?: number): void;
}

/** Vara, linha e boia mostradas na cena durante a pesca ativa. */
export function createBobber(): BobberEntity {
  const { rodBase, rodTip, bobber } = LAYOUT.fishing;
  const base = new Vector3(...rodBase);
  const tip = new Vector3(...rodTip);
  const group = new Group();
  group.visible = false;

  const rodLength = base.distanceTo(tip);
  const rod = new ShapeBuilder().cylinder(0.025, 0.06, rodLength, PALETTE.woodDark, { at: [0, rodLength / 2, 0] }, 8).build('rod');
  rod.position.copy(base);
  rod.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), tip.clone().sub(base).normalize());

  const float = new ShapeBuilder()
    .sphere(0.2, PALETTE.red, { scale: [1, 0.9, 1] })
    .cylinder(0.15, 0.19, 0.1, PALETTE.white, { at: [0, 0.12, 0] })
    .cylinder(0.02, 0.02, 0.25, PALETTE.iron, { at: [0, 0.28, 0] }, 6)
    .build('bobber');
  const line = new Line(new BufferGeometry().setFromPoints([tip, tip]), new LineBasicMaterial({ color: PALETTE.white }));
  line.frustumCulled = false;
  const ripple = new Mesh(
    new RingGeometry(0.34, 0.44, 28).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: PALETTE.water.foam, transparent: true, depthWrite: false }),
  );
  group.add(rod, float, line, ripple);

  let mode: BobberMode = 'hidden';
  let progress = 0;
  return {
    object: group,
    setMode(next, value = 0) {
      mode = next;
      progress = value;
      group.visible = mode !== 'hidden';
    },
    update: (_dt, time) => {
      if (mode === 'hidden') return;
      // Ao recolher, a boia se aproxima do cais.
      const pull = mode === 'reeling' ? progress * 0.75 : 0;
      const u = bobber[0] + (rodTip[0] - bobber[0]) * pull + (mode === 'reeling' ? Math.sin(time * 9) * 0.12 : 0);
      const v = bobber[1] + (rodTip[2] - bobber[1]) * pull;
      const water = waveHeight(u, v, time);
      const dip = mode === 'bite' ? -0.12 + Math.sin(time * 26) * 0.1 : 0;
      float.position.set(u, water + 0.08 + dip, v);
      line.geometry.setFromPoints([tip, new Vector3(u, float.position.y + 0.4, v)]);
      const t = (time * (mode === 'waiting' ? 0.6 : 2.2)) % 1;
      ripple.position.set(u, water + 0.06, v);
      ripple.scale.setScalar(0.6 + t * 1.8);
      ripple.material.opacity = 0.8 * (1 - t);
    },
  };
}
