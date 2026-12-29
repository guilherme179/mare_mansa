import { Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { PALETTE } from '../config/palette';
import { ShapeBuilder } from '../render/ShapeBuilder';
import type { Entity } from './Entity';

const WALL = { width: 4.4, depth: 3.4, height: 2.2, base: 0.35 };

/** Cabana do pescador: tábuas, telhado de telhas, chaminé com fumaça e varanda. */
export function createCabin(): Entity {
  const b = new ShapeBuilder();
  const { width: w, depth: d, height: h, base } = WALL;
  const top = base + h;

  // Fundação de pedra
  for (let i = -3; i <= 3; i++) {
    for (const z of [d / 2, -d / 2]) b.box([0.68, base + 0.1, 0.4], i % 2 ? PALETTE.stone : PALETTE.stoneDark, { at: [i * 0.66, base / 2, z] }, 0.14);
  }
  // Paredes em tábuas horizontais
  const planks = 8;
  for (let i = 0; i < planks; i++) {
    const y = base + (i + 0.5) * (h / planks);
    b.box([w, h / planks + 0.015, d], i % 2 ? PALETTE.plaster : PALETTE.plasterDark, { at: [0, y, 0] }, 0.05);
  }
  for (const x of [-w / 2, w / 2]) {
    for (const z of [-d / 2, d / 2]) b.box([0.24, h + 0.1, 0.24], PALETTE.woodDark, { at: [x, base + h / 2, z] });
  }

  // Empenas em degraus e telhado de duas águas com fileiras de telhas
  const rise = 1.5;
  for (let i = 0; i < 9; i++) {
    const t = i / 9;
    b.box([w - 0.05, rise / 9 + 0.02, d * (1 - t)], PALETTE.plaster, { at: [0, top + (i + 0.5) * (rise / 9), 0] }, 0.02);
  }
  const run = d / 2 + 0.45;
  const slope = Math.atan2(rise + 0.1, run);
  const length = Math.hypot(run, rise + 0.1);
  const rows = 7;
  for (const side of [1, -1]) {
    for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows;
      const z = side * run * (1 - t);
      const y = top - 0.12 + (rise + 0.1) * t + 0.12;
      const tiles = 9;
      const tileW = (w + 0.7) / tiles;
      for (let k = 0; k < tiles; k++) {
        const x = -(w + 0.7) / 2 + tileW * (k + 0.5);
        // Fileiras no mesmo plano: a sobreposição cabe nos dois chanfros, senão as cores se misturam na emenda.
        b.box([tileW - 0.02, 0.13, length / rows + 0.09], (r + k) % 3 === 0 ? PALETTE.roofDark : PALETTE.roof, { at: [x, y, z], rot: [side * slope, 0, 0] }, 0.06);
      }
    }
  }
  b.cylinder(0.1, 0.1, w + 0.85, PALETTE.woodDark, { at: [0, top + rise + 0.13, 0], rot: [0, 0, Math.PI / 2] });

  // Porta (frente, +z)
  const front = d / 2;
  b.box([1.0, 1.55, 0.14], PALETTE.woodDark, { at: [-0.7, base + 0.77, front + 0.02] });
  b.box([0.82, 1.42, 0.14], PALETTE.teal, { at: [-0.7, base + 0.71, front + 0.06] });
  b.cylinder(0.41, 0.41, 0.14, PALETTE.teal, { at: [-0.7, base + 1.42, front + 0.055], rot: [Math.PI / 2, 0, 0] }, 20);
  b.sphere(0.06, PALETTE.yellow, { at: [-0.42, base + 0.72, front + 0.16] });

  // Janelas com venezianas e floreiras
  const windowAt = (x: number, y: number, z: number, turn: number): void => {
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const part = (lx: number, ly: number, lz: number, size: [number, number, number], color: number): void => {
      b.box(size, color, { at: [x + lx * cos + lz * sin, y + ly, z - lx * sin + lz * cos], rot: [0, turn, 0] }, 0.03);
    };
    part(0, 0, 0.02, [0.9, 0.82, 0.1], PALETTE.woodDark);
    part(0, 0, 0.06, [0.72, 0.64, 0.08], PALETTE.glass);
    part(0, 0, 0.11, [0.06, 0.66, 0.04], PALETTE.cream);
    part(0, 0, 0.11, [0.74, 0.06, 0.04], PALETTE.cream);
    for (const s of [-1, 1]) part(s * 0.62, 0, 0.06, [0.28, 0.82, 0.08], PALETTE.blue);
    part(0, -0.56, 0.14, [0.9, 0.2, 0.22], PALETTE.wood);
    for (let i = -3; i <= 3; i++) part(i * 0.12, -0.41, 0.16, [0.1, 0.1, 0.12], i % 2 ? PALETTE.red : PALETTE.leaf);
  };
  windowAt(1.05, base + 1.2, front, 0);
  windowAt(w / 2, base + 1.2, 0, Math.PI / 2);
  windowAt(-w / 2, base + 1.2, 0, -Math.PI / 2);

  // Varanda e degrau
  for (let i = 0; i < 8; i++) b.box([0.53, 0.14, 1.1], i % 2 ? PALETTE.wood : PALETTE.woodLight, { at: [-1.8 + i * 0.52, 0.22, front + 0.6] });
  b.box([1.2, 0.12, 0.4], PALETTE.woodDark, { at: [-0.7, 0.1, front + 1.35] });

  // Toldo sobre a porta
  b.box([1.5, 0.1, 0.8], PALETTE.roofDark, { at: [-0.7, base + 2.02, front + 0.36], rot: [0.32, 0, 0] });

  // Chaminé
  const chimney = { x: 1.25, z: -0.55 };
  b.box([0.6, 1.7, 0.6], PALETTE.stone, { at: [chimney.x, top + 0.85, chimney.z] }, 0.1);
  b.box([0.76, 0.2, 0.76], PALETTE.stoneDark, { at: [chimney.x, top + 1.75, chimney.z] });

  // Placa com peixe na empena
  b.cylinder(0.5, 0.5, 0.1, PALETTE.woodDark, { at: [w / 2 + 0.05, top + 0.45, 0], rot: [0, 0, Math.PI / 2] }, 20);
  b.sphere(0.25, PALETTE.fish, { at: [w / 2 + 0.12, top + 0.45, 0.06], scale: [0.3, 0.65, 1.2] });
  b.cone(0.16, 0.26, PALETTE.fish, { at: [w / 2 + 0.12, top + 0.45, -0.3], rot: [Math.PI / 2, 0, 0], scale: [0.3, 1, 1] }, 4);

  // Boia salva-vidas na parede
  b.torus(0.26, 0.09, PALETTE.red, { at: [0.15, base + 0.85, front + 0.1] });

  const group = new Group();
  group.add(b.build('cabin'));

  // Fumaça
  const puffs = Array.from({ length: 6 }, () => {
    const puff = new Mesh(new SphereGeometry(0.22, 10, 8), new MeshStandardMaterial({ color: PALETTE.white, transparent: true, depthWrite: false }));
    group.add(puff);
    return puff;
  });

  return {
    object: group,
    update: (_dt, time) => {
      puffs.forEach((puff, i) => {
        const t = (time * 0.16 + i / puffs.length) % 1;
        puff.position.set(chimney.x + t * 0.9 + Math.sin(t * 7 + i) * 0.12, top + 2 + t * 2.3, chimney.z - t * 0.3);
        puff.scale.setScalar(0.45 + t * 1.1);
        puff.material.opacity = 0.75 * Math.sin(Math.PI * t);
      });
    },
  };
}
