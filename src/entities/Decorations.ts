import { Group, type Mesh } from 'three';
import { PALETTE } from '../config/palette';
import { LAYOUT } from '../config/world';
import type { DecorationId } from '../data/decorations';
import { ShapeBuilder } from '../render/ShapeBuilder';
import { terrainHeight } from '../world/terrain';
import type { Entity } from './Entity';

const MODELS: Record<DecorationId, (b: ShapeBuilder) => void> = {
  flowerbed: (b) => {
    b.box([1.5, 0.22, 0.8], PALETTE.woodDark, { at: [0, 0.11, 0] });
    const colors = [PALETTE.red, PALETTE.yellow, PALETTE.pink, PALETTE.white];
    for (let i = 0; i < 12; i++) {
      const x = -0.6 + (i % 6) * 0.24;
      const z = i < 6 ? -0.18 : 0.18;
      b.sphere(0.13, PALETTE.leaf, { at: [x, 0.26, z] }).sphere(0.08, colors[i % 4]!, { at: [x, 0.4, z] });
    }
  },
  bench: (b) => {
    for (let i = 0; i < 2; i++) b.box([1.5, 0.09, 0.24], PALETTE.woodLight, { at: [0, 0.45, -0.1 + i * 0.27] });
    for (let i = 0; i < 2; i++) b.box([1.5, 0.18, 0.07], PALETTE.wood, { at: [0, 0.72 + i * 0.24, -0.27] });
    for (const x of [-0.62, 0.62]) {
      b.box([0.1, 1.1, 0.1], PALETTE.iron, { at: [x, 0.55, -0.27] }).box([0.1, 0.45, 0.1], PALETTE.iron, { at: [x, 0.22, 0.2] });
    }
  },
  flag: (b) => {
    b.cylinder(0.3, 0.38, 0.25, PALETTE.stone, { at: [0, 0.12, 0] });
    b.cylinder(0.05, 0.07, 3.2, PALETTE.woodDark, { at: [0, 1.7, 0] });
    b.box([1.1, 0.65, 0.05], PALETTE.teal, { at: [0.6, 2.9, 0] }, 0.02);
    b.sphere(0.17, PALETTE.yellow, { at: [0.6, 2.9, 0], scale: [1.4, 0.8, 0.4] });
    b.sphere(0.09, PALETTE.yellow, { at: [0, 3.34, 0] });
  },
  umbrella: (b) => {
    b.cylinder(0.04, 0.04, 1.7, PALETTE.white, { at: [0, 0.85, 0], rot: [0, 0, 0.1] });
    b.cone(1.1, 0.5, PALETTE.red, { at: [-0.1, 1.75, 0], rot: [0, 0, 0.1] }, 10);
    b.cone(0.75, 0.36, PALETTE.cream, { at: [-0.12, 1.86, 0], rot: [0, 0.32, 0.1] }, 10);
    b.box([0.7, 0.05, 1.3], PALETTE.blue, { at: [0.9, 0.04, 0.2] }, 0.02);
    b.sphere(0.2, PALETTE.yellow, { at: [-0.8, 0.2, 0.5] });
  },
  garland: (b) => {
    for (const x of [-2, 2]) b.cylinder(0.06, 0.09, 2.3, PALETTE.woodDark, { at: [x, 1.15, 0] });
    const colors = [PALETTE.yellow, PALETTE.red, PALETTE.teal, PALETTE.pink];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const y = 2.25 - Math.sin(t * Math.PI) * 0.45;
      b.sphere(0.04, PALETTE.iron, { at: [-2 + t * 4, y, 0] });
      if (i % 2) b.sphere(0.12, colors[(i >> 1) % 4]!, { at: [-2 + t * 4, y - 0.14, 0], scale: [1, 1.25, 1] });
    }
  },
  palm: (b) => {
    for (const [x, z, h, lean] of [[0, 0, 2.6, 0.18], [0.9, 0.6, 2, -0.22]] as const) {
      const segments = 6;
      for (let i = 0; i < segments; i++) {
        b.cylinder(0.11, 0.15, h / segments + 0.05, i % 2 ? PALETTE.wood : PALETTE.woodDark, {
          at: [x + lean * (i / segments) ** 2 * 2, (i + 0.5) * (h / segments), z],
          rot: [0, 0, -lean * (i / segments)],
        });
      }
      const top = x + lean * 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        b.sphere(0.5, i % 2 ? PALETTE.leaf : PALETTE.leafLight, {
          at: [top + Math.cos(a) * 0.55, h - 0.05, z + Math.sin(a) * 0.55],
          rot: [0, -a, -0.35],
          scale: [1.5, 0.14, 0.45],
        });
      }
      b.sphere(0.14, PALETTE.woodDark, { at: [top, h - 0.05, z] });
    }
  },
  well: (b) => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      b.box([0.36, 0.55, 0.24], i % 2 ? PALETTE.stone : PALETTE.stoneDark, { at: [Math.cos(a) * 0.55, 0.27, Math.sin(a) * 0.55], rot: [0, -a + Math.PI / 2, 0] });
    }
    b.cylinder(0.48, 0.48, 0.05, PALETTE.blue, { at: [0, 0.4, 0] }, 16);
    for (const x of [-0.55, 0.55]) b.box([0.12, 1.3, 0.12], PALETTE.woodDark, { at: [x, 1.05, 0] });
    b.cone(0.95, 0.55, PALETTE.roof, { at: [0, 1.95, 0], rot: [0, Math.PI / 4, 0] }, 4);
  },
  statue: (b) => {
    b.box([1.4, 0.5, 1], PALETTE.stoneDark, { at: [0, 0.25, 0] }, 0.1);
    b.box([1, 0.4, 0.7], PALETTE.stone, { at: [0, 0.68, 0] }, 0.1);
    b.sphere(0.55, PALETTE.yellow, { at: [0, 1.75, 0], rot: [0, 0, 0.75], scale: [1.5, 0.7, 0.5] });
    b.cone(0.38, 0.55, PALETTE.yellow, { at: [-0.7, 1.12, 0], rot: [0, 0, -0.8], scale: [1, 1, 0.3] }, 4);
    b.cone(0.22, 0.4, PALETTE.yellow, { at: [-0.2, 2.15, 0], rot: [0, 0, 0.75], scale: [1, 1, 0.3] }, 4);
    b.sphere(0.09, PALETTE.woodDark, { at: [0.45, 2.22, 0.22] });
  },
};

export interface DecorationsEntity extends Entity {
  sync(owned: readonly string[]): void;
}

export function createDecorations(): DecorationsEntity {
  const group = new Group();
  const placed = new Map<string, Mesh>();
  return {
    object: group,
    sync(owned) {
      for (const [id, model] of Object.entries(MODELS)) {
        if (!owned.includes(id)) {
          const mesh = placed.get(id);
          if (mesh) {
            group.remove(mesh);
            mesh.geometry.dispose();
            placed.delete(id);
          }
        } else if (!placed.has(id)) {
          const builder = new ShapeBuilder();
          model(builder);
          const mesh = builder.build(id);
          const { u, v, rotation } = LAYOUT.decorations[id as DecorationId];
          mesh.position.set(u, terrainHeight(u, v), v);
          mesh.rotation.y = rotation;
          group.add(mesh);
          placed.set(id, mesh);
        }
      }
    },
  };
}
