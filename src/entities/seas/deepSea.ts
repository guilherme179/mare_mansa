import { BufferAttribute, Color, CylinderGeometry, type BufferGeometry } from 'three';
import { PALETTE } from '../../config/palette';
import { createRandom } from '../../core/random';
import { ShapeBuilder } from '../../render/ShapeBuilder';
import { waveHeight } from '../../world/waves';
import { around, lathe, orb, TAU, tube } from '../decorationParts';
import { createSilhouette, createVeil, Flock, Glow, mix, sceneGroup, smoothstep, softMax, solid, veilMaterial, type Floor, type SeaBuilder } from './seaParts';

/** Rochedos: [x, z, raio no pé, altura]. */
const SPIRES: readonly (readonly [number, number, number, number])[] = [
  [4.9, -6, 1.3, 6.2], [6.7, -4.5, 0.95, 3.7], [3, -7.9, 0.9, 4.1], [-4.6, -7, 1.05, 4.6], [-6.1, -6, 0.7, 2.4], [0.4, -13.4, 1.1, 5], [2, -14.6, 0.8, 3.2],
  [10.2, 3.4, 1, 3], [11.4, 4.6, 0.7, 1.7], [-9.2, 6.2, 0.9, 2.2], [-6.4, -16, 1, 4.4], [11.6, -10.6, 1.2, 5.2], [-12, -10.4, 1.1, 4.2],
];
const LANTERN_SPIRE = 1;
const BUOY = [-1.7, -3.3] as const;

/** Pedras caídas nos pés dos rochedos: [x, z, raio]. */
const STONES = [[5.95, -3.7, 0.42], [3.75, -5.1, 0.45], [-3.6, -6.2, 0.42], [-5.3, -7.7, 0.5], [9.2, 4.2, 0.4]] as const;

const floor: Floor = (x, z) => [...SPIRES, ...STONES].reduce((y, [sx, sz, r]) => softMax(y, 0.1 - Math.max(0, Math.hypot(x - sx, z - sz) - r * 0.92) * 2.1, 0.5), -6);

/** Pedra alta e fina em camadas, com faces chapadas, escura e molhada embaixo. */
function spire(b: ShapeBuilder, x: number, z: number, radius: number, height: number, seed: number): void {
  const random = createRandom(seed);
  const [sides, rings] = [8, 7];
  const g: BufferGeometry = new CylinderGeometry(1, 1, 1, sides, rings);
  const p = g.getAttribute('position');
  const lean = [(random() - 0.5) * 0.5, (random() - 0.5) * 0.35] as const;
  // Cada camada tem a própria largura: a pedra parece empilhada pelo vento.
  const widths = Array.from({ length: rings + 1 }, (_, i) => mix(1.02, 0.42, (i / rings) ** 0.85) * (i === rings ? 0.8 : 0.9 + random() * 0.26));
  const jag = Array.from({ length: sides * (rings + 1) }, () => 0.86 + random() * 0.28);
  for (let i = 0; i < p.count; i++) {
    const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)];
    const row = Math.round((py + 0.5) * rings);
    const column = ((Math.round((Math.atan2(px, pz) / TAU) * sides) % sides) + sides) % sides;
    const k = Math.hypot(px, pz) < 0.5 ? 0 : radius * widths[row]! * jag[row * sides + column]!;
    const a = (column / sides) * TAU + row * 0.12;
    const t = row / rings;
    const step = (jag[row * sides]! - 1) * 0.5 * (row > 0 && row < rings ? 1 : 0);
    p.setXYZ(i, Math.sin(a) * k + lean[0] * t * height * 0.3, t * height - 0.9 + step + (row === rings ? jag[(row - 1) * sides + column]! * 0.5 - 0.5 : 0), Math.cos(a) * k + lean[1] * t * height * 0.3);
  }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  g.dispose();
  b.add(flat, 0x8492a6, { at: [x, 0, z] });
}

/** Meio do topo de um rochedo, a mesma conta de `spire`. */
function topOf(i: number): [number, number, number] {
  const [x, z, , height] = SPIRES[i]!;
  const random = createRandom(40 + i);
  return [x + (random() - 0.5) * 0.5 * height * 0.3, height - 0.92, z + (random() - 0.5) * 0.35 * height * 0.3];
}

function rocks(): BufferGeometry {
  const b = new ShapeBuilder();
  SPIRES.forEach(([x, z, r, h], i) => spire(b, x, z, r, h, 40 + i));
  for (const [x, z, r] of STONES) b.blob(r, 0x76849a, { at: [x, 0, z], scale: [1.1, 0.7, 1] }, 0.16, 1);
  const { geometry } = b.build();
  // Pé molhado e escuro, topo claro com musgo.
  const [p, n, c] = [geometry.getAttribute('position'), geometry.getAttribute('normal'), geometry.getAttribute('color') as BufferAttribute];
  const [color, other] = [new Color(), new Color()];
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    color.fromBufferAttribute(c, i);
    color.lerp(other.setHex(0x3a4a63), 1 - smoothstep(y, 0.05, 1.5));
    color.lerp(other.setHex(0xb9c3cf), smoothstep(y, 1.6, 5) * 0.55);
    if (y > 0.5) color.lerp(other.setHex(0x6f9c7c), smoothstep(n.getY(i), 0.55, 0.8) * 0.85);
    c.setXYZ(i, color.r, color.g, color.b);
  }
  return geometry;
}

/** Poste torto com a lanterna que alguém ainda acende. */
function lamppost(b: ShapeBuilder): void {
  tube(b, [[0, -0.2, 0], [0.04, 0.7, 0], [-0.03, 1.5, 0]], [0.085, 0.07, 0.06], PALETTE.woodDark, 3, 6);
  tube(b, [[-0.03, 1.42, 0], [-0.3, 1.56, 0.05], [-0.62, 1.46, 0.1]], [0.05, 0.045, 0.035], PALETTE.woodDark, 3, 5);
  b.cylinder(0.012, 0.012, 0.16, PALETTE.iron, { at: [-0.6, 1.38, 0.1] }, 4);
  b.cone(0.19, 0.14, PALETTE.iron, { at: [-0.6, 1.27, 0.1] }, 6);
  b.cylinder(0.115, 0.095, 0.24, 0xffe08a, { at: [-0.6, 1.09, 0.1] }, 6);
  b.cylinder(0.12, 0.12, 0.05, PALETTE.iron, { at: [-0.6, 0.95, 0.1] }, 6);
  around(5, (a) => orb(b, 0.12 + Math.cos(a * 3) * 0.03, 0x76849a, { at: [Math.cos(a) * 0.2, -0.02, Math.sin(a) * 0.2] }, 6, 4));
}

/** Boia sinaleira antiga, com ferrugem e craca. */
function beacon(): ShapeBuilder {
  const b = new ShapeBuilder();
  lathe(b, 0x9c4437, [[0, -0.45], [0.5, -0.4], [0.72, -0.1], [0.72, 0.1]], 14);
  lathe(b, PALETTE.cream, [[0.735, 0.1], [0.735, 0.24]], 14);
  lathe(b, 0xb5563f, [[0.72, 0.24], [0.6, 0.36], [0, 0.38]], 14);
  around(4, (a) => tube(b, [[Math.cos(a) * 0.46, 0.34, Math.sin(a) * 0.46], [Math.cos(a) * 0.2, 1.6, Math.sin(a) * 0.2]], [0.045, 0.04], 0xb5563f, 1, 5), Math.PI / 4);
  b.torus(0.34, 0.03, PALETTE.cream, { at: [0, 0.95, 0], rot: [Math.PI / 2, 0, 0] });
  // Sino no meio da gaiola.
  lathe(b, 0xd9a441, [[0.2, 0.72], [0.15, 0.82], [0.12, 0.98], [0, 1.04]], 9);
  b.cylinder(0.27, 0.27, 0.07, PALETTE.iron, { at: [0, 1.62, 0] }, 10);
  b.cylinder(0.15, 0.15, 0.3, 0xffe08a, { at: [0, 1.8, 0] }, 8);
  around(4, (a) => b.cylinder(0.015, 0.015, 0.32, PALETTE.iron, { at: [Math.cos(a) * 0.17, 1.8, Math.sin(a) * 0.17] }, 4));
  b.cone(0.25, 0.2, 0x9c4437, { at: [0, 2.04, 0] }, 10);
  around(9, (a, i) => orb(b, 0.05, 0xd9d2c4, { at: [Math.cos(a) * 0.71, -0.02 + (i % 3) * 0.05, Math.sin(a) * 0.71] }, 5, 3), 0.2);
  return b;
}

/** Água-viva translúcida; a transparência vai na cor do vértice. */
function jellyfish(): BufferGeometry {
  const b = new ShapeBuilder();
  lathe(b, 0xc9f4ff, [[0.5, 0], [0.47, 0.16], [0.34, 0.33], [0.14, 0.42], [0, 0.43]], 12);
  around(12, (a) => orb(b, 0.07, 0xffffff, { at: [Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48] }, 5, 3));
  around(4, (a) => orb(b, 0.12, 0xffb8e6, { at: [Math.cos(a) * 0.17, 0.32, Math.sin(a) * 0.17], scale: [1, 0.4, 1] }, 6, 4), 0.4);
  // Tentáculos caem para o fundo; vistos de cima, saem por baixo na tela.
  around(7, (a, i) => tube(b, [[Math.cos(a) * 0.3, -0.02, Math.sin(a) * 0.3], [Math.cos(a) * 0.34, -0.5, Math.sin(a) * 0.34 + 0.12], [Math.cos(a) * 0.24, -1 - (i % 3) * 0.22, Math.sin(a) * 0.24]], [0.035, 0.028, 0.012], 0xa9dcff, 4, 3), 0.2);
  const { geometry } = b.build();
  const [p, c] = [geometry.getAttribute('position'), geometry.getAttribute('color') as BufferAttribute];
  const faded = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) faded.set([c.getX(i), c.getY(i), c.getZ(i), 0.62 * smoothstep(p.getY(i), -1.5, 0.1)], i * 4);
  geometry.setAttribute('color', new BufferAttribute(faded, 4));
  return geometry;
}

const JELLIES = [[0.8, 6, 1.05], [-3.6, 6.6, 0.8], [4.4, 5, 0.75], [8.4, 0.3, 0.9], [2.2, -4.6, 0.75], [-7.4, -2.8, 0.85], [-1.4, -8.4, 0.95], [6.8, 8.2, 0.9], [-7.8, 9, 0.8], [-3, -12.4, 0.8]] as const;
const JELLY_COLORS = [0x7fe3ff, 0xc7a2ff, 0xff9fd2];
const PLANKTON = 34;
/** Halo, miolo e reflexo da lanterna e da boia. */
const LAMPS = 6;
/** Segundos entre duas passagens do vulto. */
const PASSAGE = 34;

/** Águas profundas: mar escuro, rochedos na névoa e luzes mansas embaixo da água. */
export const deepSea: SeaBuilder = (spot) => {
  const still = new ShapeBuilder();
  const [lx, ly, lz] = topOf(LANTERN_SPIRE);
  still.group({ at: [lx, ly, lz], rot: [0, 0, 0.05] }, () => lamppost(still));
  const post = still.build('lamppost');
  const stones = solid('spires', rocks());
  const lamp: [number, number, number] = [lx - 0.62, ly + 1.1, lz + 0.1];
  const buoy = beacon().build('beacon');
  buoy.rotation.order = 'YXZ';

  const jellies = new Flock('jellies', jellyfish(), JELLIES.length, veilMaterial);
  jellies.mesh.renderOrder = 2;
  JELLIES.forEach((_, i) => jellies.tint(i, new Color(JELLY_COLORS[i % 3]).lerp(new Color(0xffffff), 0.35)));

  // Baleia antiga: nadadeiras no peito, rabo largo no fim.
  const giant = createSilhouette(11, [[0, 0.1], [0.04, 0.55], [0.16, 1.15], [0.25, 1.35], [0.3, 2.5], [0.36, 2.3], [0.4, 1.35], [0.55, 1.05], [0.74, 0.5], [0.87, 0.24], [0.93, 1.05], [0.97, 1.5], [1, 0.3]], 0x020d1c, 40);
  // Uma curva larga que entra pelo alto à esquerda e sai embaixo à direita, por trás e à frente do barco.
  const route = (d: number): readonly [number, number] => [-19 + d * 0.86, -9 + d * 0.32 + Math.sin(d * 0.13) * 3.4];

  const random = createRandom(63);
  const mist = createVeil(Array.from({ length: 15 }, (_, i) => ({
    at: [-15 + (i % 5) * 7.5 + random() * 3, 0.5 + random() * 0.9, [-12.5, -6.6, 6.4][i % 3]! + random() * 2.4] as [number, number, number],
    size: [4.5 + random() * 3.5, 1.5 + random() * 0.9] as const, color: 0xc3dbe8, alpha: 0.26 + random() * 0.14,
  })));
  const dust = Array.from({ length: PLANKTON }, () => ({ x: -12 + random() * 24, z: -14 + random() * 26, size: 0.07 + random() * 0.09, beat: random() * TAU }));
  const glow = new Glow(LAMPS + JELLIES.length + PLANKTON);

  return {
    object: sceneGroup('deep-sea', spot, stones, post, buoy, giant.mesh, jellies.mesh, mist, glow.mesh),
    water: {
      center: spot.view, extent: 24, floor, shallow: 0x35899f, deep: 0x144468, foam: 0xcfe8ee,
      fade: [1.6, 1], opacity: [0.7, 1], caustics: 0, glints: 0.13,
    },
    update(time) {
      const { u, v } = spot.view;
      const [bx, bz] = BUOY;
      const water = (x: number, z: number): number => waveHeight(u + x, v + z, time);
      buoy.position.set(bx, water(bx, bz), bz);
      buoy.rotation.set(Math.sin(time * 0.9) * 0.09, time * 0.05, Math.sin(time * 0.7 + 1) * 0.09);

      // Luzes: a lanterna treme de leve, a boia acende e apaga devagar.
      const flame = 0.85 + Math.sin(time * 2.3) * 0.06 + Math.sin(time * 3.7) * 0.05;
      const signal = 0.25 + 0.75 * smoothstep(Math.sin(time * 1.1), -0.2, 0.9);
      const top = buoy.position.y + 1.8;
      glow.light(0, lamp, [2.1, 2.1], 0xffb347, 0.75 * flame, true);
      glow.light(1, [lamp[0] - 0.6, 0.3, lamp[2] + 3.4], [3.4, 2.1], 0xffa03a, 0.3 * flame);
      glow.light(2, [bx - buoy.rotation.z * 1.8, top, bz + buoy.rotation.x * 1.8], [1.4, 1.4], 0xff7a4a, 0.85 * signal, true);
      glow.light(3, [bx, 0.3, bz + 0.4], [2.6, 1.8], 0xff6a3a, 0.3 * signal);

      glow.light(4, lamp, [0.42, 0.42], 0xfff0b8, flame, true);
      glow.light(5, [bx - buoy.rotation.z * 1.8, top, bz + buoy.rotation.x * 1.8 + 0.2], [0.4, 0.4], 0xffd9a8, signal, true);

      JELLIES.forEach(([x, z, size], i) => {
        const beat = time * 0.9 + i * 1.7;
        const [px, pz] = [x + Math.sin(time * 0.11 + i * 2) * 0.9, z + Math.cos(time * 0.09 + i) * 0.7];
        // Fecha depressa, abre devagar.
        const pulse = Math.sin(beat + Math.sin(beat) * 0.5);
        jellies.place(i, px, 0.32 + pulse * 0.06, pz, i, 0.18, Math.sin(time * 0.3 + i) * 0.14, size * (1 + pulse * 0.09), size * (1 - pulse * 0.12), size * (1 + pulse * 0.09));
        glow.light(LAMPS + i, [px, 0.24, pz], [size * 1.7, size * 1.45], JELLY_COLORS[i % 3]!, 0.42 + pulse * 0.12);
      });
      dust.forEach(({ x, z, size, beat }, i) => {
        glow.light(LAMPS + JELLIES.length + i, [x + Math.sin(time * 0.12 + beat) * 0.8, 0.2, z + Math.cos(time * 0.1 + beat) * 0.6], [size, size], 0x8ff5ff, 0.75 * Math.max(0, Math.sin(time * 0.7 + beat)) ** 2, true);
      });

      const turn = (time + PASSAGE * 0.72) % PASSAGE;
      const d = turn * 2.1 - 2;
      giant.swim(route, d, time, 0.6 * smoothstep(d, 2, 10) * (1 - smoothstep(d, 42, 52)));
      mist.position.set(Math.sin(time * 0.05) * 2.4, 0, Math.cos(time * 0.04) * 0.5);
    },
  };
};
