import { Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { PALETTE } from '../config/palette';
import { LAYOUT } from '../config/world';
import { ShapeBuilder } from '../render/ShapeBuilder';
import { terrainHeight } from '../world/terrain';
import { waveHeight } from '../world/waves';
import type { Entity } from './Entity';

/** Caixotes, barris, pedras, cerca, varal de peixes e postes: tudo estático em uma malha. */
function staticProps(): Entity {
  const b = new ShapeBuilder();

  LAYOUT.crates.forEach(([u, v], i) => {
    const y = terrainHeight(u, v) + (i === 2 ? 0.86 : 0.3);
    b.box([0.6, 0.6, 0.6], PALETTE.woodLight, { at: [u, y, v], rot: [0, i * 0.5, 0] });
    for (const dy of [-0.22, 0.22]) b.box([0.66, 0.08, 0.66], PALETTE.woodDark, { at: [u, y + dy, v], rot: [0, i * 0.5, 0] }, 0.02);
  });

  for (const [u, v] of LAYOUT.barrels) {
    const y = terrainHeight(u, v);
    b.cylinder(0.26, 0.26, 0.2, PALETTE.wood, { at: [u, y + 0.4, v] }, 14);
    b.cylinder(0.3, 0.25, 0.28, PALETTE.wood, { at: [u, y + 0.16, v] }, 14);
    b.cylinder(0.25, 0.3, 0.28, PALETTE.wood, { at: [u, y + 0.64, v] }, 14);
    for (const h of [0.18, 0.62]) b.torus(0.29, 0.025, PALETTE.iron, { at: [u, y + h, v], rot: [Math.PI / 2, 0, 0] });
  }

  LAYOUT.rocks.forEach(([u, v], i) => {
    const y = Math.max(terrainHeight(u, v), -0.2);
    b.blob(0.6 + (i % 3) * 0.18, PALETTE.stone, { at: [u, y + 0.1, v], scale: [1.2, 0.7, 1], rot: [0, i, 0] }, 0.18);
    b.blob(0.35, PALETTE.stoneDark, { at: [u + 0.7, y, v + 0.3], rot: [i, 0, 0] }, 0.2);
  });

  const fence = LAYOUT.fence;
  for (let u = fence.fromU; u <= fence.toU; u += 0.75) {
    const y = terrainHeight(u, fence.v);
    b.box([0.14, 0.75, 0.14], PALETTE.woodLight, { at: [u, y + 0.35, fence.v] });
    if (u + 0.75 <= fence.toU) {
      for (const h of [0.28, 0.55]) b.box([0.75, 0.09, 0.07], PALETTE.wood, { at: [u + 0.375, y + h, fence.v] }, 0.02);
    }
  }

  // Varal de peixes e rede secando
  const rack = LAYOUT.fishRack;
  const ry = terrainHeight(rack.u, rack.v);
  const cos = Math.cos(rack.rotation);
  const sin = Math.sin(rack.rotation);
  const at = (x: number, y: number, z = 0): [number, number, number] => [rack.u + x * cos + z * sin, ry + y, rack.v - x * sin + z * cos];
  for (const x of [-1.3, 1.3]) b.cylinder(0.07, 0.09, 1.7, PALETTE.woodDark, { at: at(x, 0.85) });
  b.cylinder(0.05, 0.05, 2.8, PALETTE.wood, { at: at(0, 1.6), rot: [0, rack.rotation, Math.PI / 2] });
  for (let i = -3; i <= 3; i++) {
    b.sphere(0.2, PALETTE.fish, { at: at(i * 0.34, 1.26), scale: [0.45, 1.2, 0.3], rot: [0, rack.rotation, 0] });
    b.cone(0.1, 0.18, PALETTE.fish, { at: at(i * 0.34, 1.0), rot: [0, rack.rotation, 0], scale: [1, 1, 0.3] }, 4);
  }
  for (let i = 0; i <= 10; i++) b.box([0.025, 0.8, 0.025], PALETTE.rope, { at: at(-1.2 + i * 0.24, 0.45, -0.35), rot: [0, rack.rotation, 0] }, 0.005);
  for (let j = 0; j <= 4; j++) b.box([2.45, 0.025, 0.025], PALETTE.rope, { at: at(0, 0.1 + j * 0.18, -0.35), rot: [0, rack.rotation, 0] }, 0.005);
  for (let i = 0; i < 5; i++) b.sphere(0.1, PALETTE.red, { at: at(-1.1 + i * 0.55, 0.85, -0.35) });

  for (const [u, v] of LAYOUT.lanterns) {
    const y = terrainHeight(u, v);
    b.cylinder(0.06, 0.09, 1.4, PALETTE.woodDark, { at: [u, y + 0.7, v] });
    b.box([0.34, 0.06, 0.34], PALETTE.iron, { at: [u, y + 1.43, v] }, 0.02);
    b.cone(0.28, 0.24, PALETTE.iron, { at: [u, y + 1.92, v], rot: [0, Math.PI / 4, 0] }, 4);
  }
  return { object: b.build('props') };
}

function lanternLights(): Entity {
  const group = new Group();
  const material = new MeshBasicMaterial({ color: 0xffd877 });
  const lights = LAYOUT.lanterns.map(([u, v]) => {
    const light = new Mesh(new SphereGeometry(0.15, 10, 8), material);
    light.position.set(u, terrainHeight(u, v) + 1.63, v);
    group.add(light);
    return light;
  });
  return {
    object: group,
    update: (_dt, time) => lights.forEach((l, i) => l.scale.setScalar(1 + Math.sin(time * 5 + i * 2) * 0.05)),
  };
}

function buoys(): Entity {
  const group = new Group();
  const items = LAYOUT.buoys.map(([u, v]) => {
    const mesh = new ShapeBuilder()
      .sphere(0.36, PALETTE.red, { scale: [1, 0.85, 1] })
      .cylinder(0.27, 0.33, 0.18, PALETTE.white, { at: [0, 0.22, 0] })
      .cylinder(0.03, 0.03, 0.55, PALETTE.iron, { at: [0, 0.55, 0] }, 6)
      .box([0.28, 0.18, 0.03], PALETTE.yellow, { at: [0.14, 0.74, 0] })
      .build('buoy');
    mesh.position.set(u, 0, v);
    group.add(mesh);
    return { mesh, u, v };
  });
  return {
    object: group,
    update: (_dt, time) => {
      for (const { mesh, u, v } of items) {
        mesh.position.y = waveHeight(u, v, time) + 0.05;
        mesh.rotation.z = Math.sin(time * 1.6 + u) * 0.12;
      }
    },
  };
}

export const createProps = (): Entity[] => [staticProps(), lanternLights(), buoys()];
