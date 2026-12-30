import { Color, CylinderGeometry, PlaneGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from '../../config/palette';
import { createRandom } from '../../core/random';
import { ShapeBuilder, type Vec3 } from '../../render/ShapeBuilder';
import { ball, facets, GOLD } from '../buildingParts';
import { around, flower, lathe, orb, TAU, tube } from '../decorationParts';
import { wildMaterial, wildModel, type WildModel } from '../wildModels';
import { birds, createSilhouette, Flock, Glow, mix, sceneGroup, seaFloor, smoothstep, softMax, solid, type Floor, type SeaBuilder } from './seaParts';

/** Ilhota, banco de areia com o marco de pedra e a ilhotinha do fundo: [x, z, raio em x, raio em z, altura]. */
const LANDS: readonly (readonly [number, number, number, number, number])[] = [[2.6, -5.9, 5.7, 3.7, 0.85], [-5.4, -4.7, 1.7, 1.15, 0.36], [-3.6, -16.4, 2.7, 1.9, 0.5], [9.8, 5.6, 1.5, 1, 0.24]];
/** Até onde vai a lagoa rasa depois da praia. */
const LAGOON = 2.5;

const floor: Floor = (x, z) => {
  let y = -6;
  for (const [cx, cz, rx, rz, top] of LANDS) {
    const [dx, dz] = [(x - cx) / rx, (z - cz) / rz];
    const angle = Math.atan2(dz, dx);
    const wobble = 1 + 0.06 * Math.sin(angle * 3 + cx) + 0.035 * Math.sin(angle * 7 + 1);
    /** Distância até a praia, em unidades de mundo. */
    const d = (wobble - Math.hypot(dx, dz)) * Math.min(rx, rz);
    const land = top * (1 - (1 - Math.min(1, d / 2)) ** 2);
    const sea = d > -LAGOON ? d * 0.34 : -LAGOON * 0.34 - (-LAGOON - d) * 0.85;
    y = softMax(y, d > 0 ? land : sea, 0.6);
  }
  return y;
};

const PALMS: readonly (readonly [number, number, number, number])[] = [
  // x, z, tamanho, giro
  [-0.9, -6.9, 1.12, 2.7], [6.6, -6.6, 1.2, 0.1], [5.3, -8.2, 1, 1.4], [0.7, -8.4, 1.05, 2], [-2, -5.6, 0.92, 3.5], [-3.9, -16.6, 1.1, 2.6], [-2.8, -16.2, 0.85, 0.2], [9.5, 5.3, 0.82, 0.4],
];
const HUT = { x: 3.3, z: -6.7, turn: -0.35 };
const STRAW = [0xe6c06a, 0xd9ad55, 0xf0cf80] as const;

/** Cabaninha de palha sobre estacas, com varanda. */
function hut(b: ShapeBuilder): void {
  const { woodDark: DARK, wood: WOOD, woodLight: LIGHT } = PALETTE;
  for (const x of [-1.15, 0, 1.15]) for (const z of [-0.8, 0.8, 1.55]) b.cylinder(0.07, 0.085, 0.8, DARK, { at: [x, 0.1, z] }, 6);
  for (let i = 0; i < 9; i++) b.box([0.285, 0.09, 2.5], i % 2 ? WOOD : LIGHT, { at: [-1.18 + i * 0.295, 0.46, 0.38] }, 0.02);
  // Paredes de bambu.
  for (let i = 0; i < 15; i++) {
    const x = -1.05 + i * 0.15;
    if (Math.abs(x + 0.35) > 0.33) b.cylinder(0.078, 0.078, 1.2, i % 2 ? 0xd8c27a : 0xcbb267, { at: [x, 1.08, 0.72] }, 6);
  }
  for (const side of [-1.05, 1.05]) for (let i = 0; i < 9; i++) b.cylinder(0.078, 0.078, 1.2, i % 2 ? 0xd8c27a : 0xcbb267, { at: [side, 1.08, -0.6 + i * 0.16] }, 6);
  b.box([0.62, 1.1, 0.04], 0x4a3326, { at: [-0.35, 1.02, 0.66] }, 0);
  // Janela com cortina florida e a luz de dentro.
  b.box([0.6, 0.5, 0.08], DARK, { at: [0.52, 1.16, 0.8] }, 0);
  b.box([0.48, 0.38, 0.1], 0xffe3a0, { at: [0.52, 1.16, 0.81] }, 0);
  for (const s of [-1, 1]) b.box([0.14, 0.4, 0.06], PALETTE.red, { at: [0.52 + s * 0.17, 1.16, 0.85] }, 0);
  // Telhado em quatro camadas de palha, com franja.
  for (let k = 0; k < 4; k++) {
    const [w, d, y] = [mix(1.95, 0.55, k / 3.4), mix(1.95, 0.42, k / 3.4), 1.62 + k * 0.33];
    b.group({ at: [0, y, 0.32], scale: [w, 1, d] }, () => b.add(new CylinderGeometry(0.5, 1, 0.5, 4, 1, k > 0).rotateY(Math.PI / 4), STRAW[k % 3]!, { at: [0, 0.18, 0] }));
    const count = 9 - k * 2;
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count - 0.5) * 2 * w * 0.72;
      b.cone(0.13, 0.3, STRAW[(i + k + 1) % 3]!, { at: [x, y - 0.1, 0.32 + d * 0.71], rot: [Math.PI, 0, 0], scale: [1.1, 1, 0.5] }, 4);
      if (i % 2 === 0) for (const s of [-1, 1]) b.cone(0.13, 0.3, STRAW[(i + k) % 3]!, { at: [s * w * 0.71, y - 0.1, 0.32 + ((i + 0.5) / count - 0.5) * 2 * d * 0.72], rot: [Math.PI, 0, 0], scale: [0.5, 1, 1.1] }, 4);
    }
  }
  tube(b, [[-0.42, 3.05, 0.32], [0, 3.12, 0.32], [0.42, 3.05, 0.32]], [0.12, 0.15, 0.12], STRAW[1], 3, 6);
  // Degraus, vaso e colar de flores na porta.
  for (let i = 0; i < 2; i++) b.box([0.72, 0.09, 0.26], LIGHT, { at: [-0.35, 0.28 - i * 0.2, 1.74 + i * 0.24] }, 0.02);
  lathe(b, PALETTE.teal, [[0.12, 0.5], [0.2, 0.62], [0.15, 0.8], [0.18, 0.86]], 9, { at: [0.95, 0, 1.35] });
  for (const [x, y, c] of [[0.86, 1, PALETTE.pink], [1.04, 1.05, PALETTE.yellow], [0.97, 1.16, PALETTE.red]] as const) flower(b, [x, y, 1.38], 0.12, c, [0.6, 0, 0]);
  around(9, (a, i) => ball(b, 0.06, [PALETTE.pink, PALETTE.white, PALETTE.yellow][i % 3]!, { at: [-0.35 + Math.cos(a) * 0.24, 1.42 + Math.sin(a) * 0.13, 0.82] }));
}

/** Rede listrada entre dois coqueiros, com almofada. */
function hammock(b: ShapeBuilder, from: Vec3, to: Vec3): void {
  const colors = [PALETTE.red, PALETTE.cream, PALETTE.yellow, PALETTE.cream, PALETTE.teal, PALETTE.cream, PALETTE.red];
  const at = (t: number, side: number): Vec3 => {
    const wide = 0.42 * Math.sin(Math.PI * t) ** 0.5 * side;
    const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
    const l = Math.hypot(dx, dz);
    return [mix(from[0], to[0], t) - (dz / l) * wide, mix(from[1], to[1], t) - Math.sin(Math.PI * t) * 0.62 + side * side * 0.1, mix(from[2], to[2], t) + (dx / l) * wide];
  };
  const steps = 10;
  colors.forEach((color, k) => {
    const [s0, s1] = [(k / colors.length) * 2 - 1, ((k + 1) / colors.length) * 2 - 1];
    const strip: Vec3[][] = [];
    for (let i = 1; i < steps - 1; i++) strip.push([at(i / steps, s0), at(i / steps, s1), at((i + 1) / steps, s1), at((i + 1) / steps, s0)]);
    facets(b, color, strip);
    // O avesso, visto quando a rede balança.
    facets(b, color, strip.map((q) => [...q].reverse()));
  });
  for (const [end, t] of [[from, 0.1], [to, 0.9]] as const) for (const s of [-1, 0, 1]) tube(b, [end, at(t, s)], [0.018, 0.018], PALETTE.rope, 1, 3);
  const [x, y, z] = at(0.24, 0);
  b.box([0.34, 0.12, 0.44], PALETTE.white, { at: [x, y + 0.1, z], rot: [0, 0.2, -0.4] }, 0.05);
}

/** Marco antigo: um peixe coroado entalhado em ouro. */
function shrine(b: ShapeBuilder): void {
  const stone = 0x9aa39c;
  b.blob(0.62, 0x868f88, { at: [0, 0.02, 0], scale: [1.25, 0.4, 1] }, 0.14, 1);
  b.box([0.86, 0.24, 0.6], stone, { at: [0, 0.3, 0], rot: [0, 0.05, 0] }, 0.05);
  b.box([0.7, 1.3, 0.4], 0xaab3ab, { at: [0, 1.02, 0], rot: [0, 0, 0.03] }, 0.08);
  b.box([0.9, 0.2, 0.52], stone, { at: [-0.02, 1.72, 0], rot: [0, 0, 0.03] }, 0.06);
  b.blob(0.2, PALETTE.leaf, { at: [-0.3, 1.82, 0.08], scale: [1.5, 0.45, 1] }, 0.1, 1);
  b.blob(0.16, PALETTE.leaf, { at: [0.32, 0.42, 0.26], scale: [1.4, 0.5, 1] }, 0.1, 1);
  b.group({ at: [0, 1.08, 0.215], rot: [0, 0, 0.03] }, () => {
    orb(b, 0.19, GOLD, { scale: [1.25, 0.72, 0.18] }, 10, 6);
    b.cone(0.13, 0.17, GOLD, { at: [0.27, 0, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.25] }, 4);
    for (const [i, h] of [0.12, 0.17, 0.12].entries()) b.cone(0.045, h, GOLD, { at: [-0.16 + i * 0.075, 0.17 + h / 2 - 0.03, 0], scale: [1, 1, 0.5] }, 4);
    orb(b, 0.025, 0x3f4a44, { at: [-0.14, 0.03, 0.04] }, 5, 3);
  });
}

/** Tudo que fica parado na areia, menos as plantas da mata. */
function camp(): BufferGeometry {
  const b = new ShapeBuilder();
  const on = (x: number, z: number, turn: number, draw: () => void, size = 1): unknown => b.group({ at: [x, floor(x, z), z], rot: [0, turn, 0], scale: [size, size, size] }, draw);
  on(HUT.x, HUT.z, HUT.turn, () => hut(b), 1.05);
  hammock(b, [-0.75, floor(-0.9, -6.9) + 1.25, -6.75], [-1.95, floor(-2, -5.6) + 1.15, -5.6 + 0.1]);
  on(-5.5, -4.9, 0.25, () => shrine(b), 1.05);
  // Fogueirinha com dois troncos, conchas, estrela e coco com canudo.
  on(0.9, -4.2, 0, () => {
    around(7, (a) => ball(b, 0.1, 0x9a9187, { at: [Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3] }));
    around(4, (a) => tube(b, [[Math.cos(a) * 0.22, 0.04, Math.sin(a) * 0.22], [0, 0.32, 0]], [0.045, 0.03], PALETTE.woodDark, 1, 5), 0.4);
    b.cone(0.12, 0.3, 0xff9a3d, { at: [0, 0.2, 0] }, 6);
    b.cone(0.07, 0.2, 0xffe08a, { at: [0, 0.2, 0.06] }, 5);
    for (const [x, z, r] of [[-0.85, 0.1, 1.3], [0.75, 0.35, -0.9]] as const) b.cylinder(0.13, 0.13, 0.85, 0x8d5f41, { at: [x, 0.12, z], rot: [Math.PI / 2, 0, r] }, 7);
  });
  on(4.9, -3.4, 0.3, () => around(5, (a) => tube(b, [[0, 0.05, 0], [Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26]], [0.1, 0.025], 0xf5823a, 2, 4)));
  on(6.6, -4.4, 0, () => {
    ball(b, 0.16, 0x7a4b32, { at: [0, 0.12, 0] });
    b.cylinder(0.13, 0.13, 0.02, PALETTE.white, { at: [0, 0.23, 0] }, 8);
    b.cylinder(0.014, 0.014, 0.26, PALETTE.red, { at: [0.04, 0.34, 0], rot: [0, 0, -0.3] }, 4);
  });
  // Prancha fincada na areia.
  on(5.9, -5, -0.3, () => {
    orb(b, 0.95, PALETTE.teal, { at: [0, 0.8, 0], scale: [0.27, 1, 0.06], rot: [-0.14, 0, 0.1] }, 12, 8);
    b.box([0.07, 1.6, 0.03], PALETTE.cream, { at: [0, 0.82, 0.055], rot: [-0.14, 0, 0.1] }, 0);
  });
  // Flores espalhadas no verde.
  const random = createRandom(409);
  const petals = [PALETTE.pink, PALETTE.white, PALETTE.red, PALETTE.yellow, 0xc58af0];
  for (let i = 0; i < 34; i++) {
    const [a, k] = [random() * TAU, 0.3 + random() * 0.42];
    const [x, z] = [2.6 + Math.cos(a) * 5.7 * k, -5.9 + Math.sin(a) * 3.7 * k];
    if (Math.hypot(x - HUT.x, z - HUT.z) < 1.9 || Math.hypot(x - 0.9, z + 4.2) < 1.2) continue;
    const y = floor(x, z);
    b.cylinder(0.015, 0.02, 0.2, PALETTE.leaf, { at: [x, y + 0.08, z] }, 3);
    flower(b, [x, y + 0.2, z], 0.09 + random() * 0.05, petals[i % petals.length]!, [0.35, 0, 0]);
  }
  return b.build().geometry;
}

const GREENS: readonly (readonly [WildModel, number, number, number])[] = [
  ['bloomBush', 5.1, -6.1, 0.72], ['bloomBush', 1.2, -7.3, 0.8], ['bush', 6.2, -7.6, 0.8], ['fern', 0.1, -6.2, 0.8], ['fern', 6.9, -5.8, 0.75], ['bush', 2.6, -8.7, 0.9], ['fern', -2.4, -6.3, 0.6],
  ['bloomBush', -0.4, -7.8, 0.62], ['fern', 4.6, -4.6, 0.6], ['fern', -6.2, -5.2, 0.45], ['bloomBush', -3.4, -17, 0.7], ['fern', -4.7, -16, 0.7], ['rock', 7.8, -5.1, 0.6], ['rock', -5, -15.4, 0.55], ['rock', 10.4, 5.5, 0.5], ['fern', 9.3, 5.6, 0.45],
];

function greenery(): BufferGeometry {
  const parts = GREENS.map(([id, x, z, size], i) => wildModel(id).rotateY(i * 1.9).scale(size, size, size).translate(x, floor(x, z) - 0.03, z));
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  return merged;
}

function parrots(): ReturnType<typeof birds> {
  const body = new ShapeBuilder();
  orb(body, 0.17, 0xe5433b, { scale: [0.8, 0.85, 1.5] }, 9, 6);
  orb(body, 0.13, 0xe5433b, { at: [0, 0.12, 0.24] }, 8, 6);
  orb(body, 0.075, PALETTE.white, { at: [0, 0.11, 0.31], scale: [1.35, 0.8, 0.6] }, 6, 4);
  body.cone(0.055, 0.13, 0x3d2820, { at: [0, 0.09, 0.4], rot: [2.2, 0, 0] }, 5);
  for (const [x, c] of [[-0.05, 0x2f6fd0], [0.05, 0xe5433b], [0, GOLD]] as const) body.box([0.06, 0.03, 0.5], c, { at: [x, -0.04, -0.42], rot: [-0.2, 0, 0] }, 0);
  const wing = new ShapeBuilder()
    .box([0.26, 0.035, 0.28], 0xe5433b, { at: [0.19, 0, 0] }, 0)
    .box([0.18, 0.035, 0.26], GOLD, { at: [0.4, 0, -0.01] }, 0)
    .box([0.22, 0.035, 0.2], 0x2f6fd0, { at: [0.58, 0, -0.03] }, 0);
  return birds(3, body, wing);
}

function crab(): ShapeBuilder {
  const b = new ShapeBuilder();
  const [shell, dark] = [0xf0623c, 0xc9482c];
  orb(b, 0.2, shell, { at: [0, 0.16, 0], scale: [1.3, 0.65, 0.95] }, 10, 6);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) tube(b, [[s * 0.18, 0.14, -0.1 + i * 0.09], [s * 0.36, 0.2, -0.14 + i * 0.12], [s * 0.44, 0, -0.17 + i * 0.15]], [0.035, 0.03, 0.015], dark, 2, 4);
    tube(b, [[s * 0.2, 0.16, 0.12], [s * 0.34, 0.2, 0.26], [s * 0.24, 0.24, 0.36]], [0.04, 0.045, 0.05], dark, 2, 5);
    orb(b, 0.09, shell, { at: [s * 0.2, 0.26, 0.4], scale: [0.8, 0.7, 1.2] }, 6, 4);
    b.cylinder(0.014, 0.014, 0.12, dark, { at: [s * 0.07, 0.3, 0.12] }, 4);
    orb(b, 0.035, PALETTE.white, { at: [s * 0.07, 0.37, 0.12] }, 6, 4);
    orb(b, 0.018, 0x2a2320, { at: [s * 0.07, 0.375, 0.15] }, 5, 3);
  }
  return b;
}

/** Por onde a lenda nada, à vista de quem pesca. */
const LEGEND = { x: 0.4, z: 6.2, reach: [3.1, 1.9] as const };
const SPARKS = 18;

/** Ilha do Sossego: praia clara, sombra de coqueiro e um brilho de ouro que ninguém explica. */
export const tropicalIsle: SeaBuilder = (spot) => {
  const patch = new Color();
  const beach = seaFloor([36, 34], -5.5, 0.56, floor, (c, x, z, y) => {
    const n = Math.sin(x * 1.3 + Math.sin(z) * 2) * Math.sin(z * 1.5 + 0.7);
    c.setHex(0xffeec4);
    c.lerp(patch.setHex(0xf0d199), 1 - smoothstep(y, -0.1, 0.12));
    c.lerp(patch.setHex(0xfff0c8), 1 - smoothstep(y, -0.45, -0.08));
    c.lerp(patch.setHex(0x58b9b4), smoothstep(-y, 0.7, 2.4));
    const [cx, cz, rx, rz] = LANDS[0]!;
    const inland = 1 - Math.hypot((x - cx) / rx, (z - cz) / rz) + n * 0.05;
    c.lerp(patch.setHex(PALETTE.grass), smoothstep(inland, 0.3, 0.38));
    if (inland > 0.4) c.lerp(patch.setHex(PALETTE.grassDark), smoothstep(n, 0.2, 0.7) * 0.6);
    const back = LANDS[2]!;
    c.lerp(patch.setHex(PALETTE.grass), smoothstep(1 - Math.hypot((x - back[0]) / back[2], (z - back[1]) / back[3]) + n * 0.05, 0.34, 0.44));
  });
  // Só o que aparece: a parte funda fica por conta da água.
  const flat = beach.geometry as PlaneGeometry;
  const position = flat.getAttribute('position');
  const kept: number[] = [];
  const index = flat.index!;
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (corners.some((k) => position.getY(k) > -3.2)) kept.push(...corners);
  }
  flat.setIndex(kept);

  const palms = new Flock('palms', wildModel('palm'), PALMS.length, wildMaterial);
  palms.mesh.castShadow = palms.mesh.receiveShadow = true;
  const flock = parrots();
  const walker = new Flock('crab', crab().build().geometry, 2);
  const legend = createSilhouette(3.4, [[0, 0.05], [0.08, 0.22], [0.28, 0.42], [0.34, 0.8], [0.42, 0.42], [0.7, 0.2], [0.84, 0.08], [0.95, 0.5], [1, 0.42]], 0xffc933, 22);
  const loop = (d: number): readonly [number, number] => {
    const a = d / 2.6;
    return [LEGEND.x + Math.cos(a) * LEGEND.reach[0], LEGEND.z + Math.sin(a) * LEGEND.reach[1]];
  };
  const halo = new Glow(4);
  const sparks = new Glow(SPARKS, 'star');
  const random = createRandom(17);
  const beats = Array.from({ length: SPARKS }, () => ({ lag: random() * 5, side: (random() - 0.5) * 1.9, beat: random() * TAU }));

  return {
    object: sceneGroup('tropical-isle', spot, beach, solid('camp', camp()), solid('greenery', greenery(), wildMaterial), palms.mesh, ...flock.meshes, walker.mesh, legend.mesh, halo.mesh, sparks.mesh),
    water: {
      center: spot.view, extent: 24, floor, shallow: 0x5fe8da, deep: 0x178cb0, foam: PALETTE.water.foam,
      fade: [2.8, 2.8], opacity: [0.3, 0.97], caustics: 0.24, glints: 0.24,
    },
    update(time) {
      PALMS.forEach(([x, z, size, turn], i) => {
        const wind = Math.sin(time * 0.8 + x * 0.5) * 0.028 + Math.sin(time * 1.9 + i) * 0.008;
        palms.place(i, x, floor(x, z) - 0.05, z, turn, wind, wind * 0.7, size);
      });

      // Dois papagaios moram no telhado; o terceiro passeia sobre a lagoa.
      const roof = floor(HUT.x, HUT.z) + 3.42;
      for (let i = 0; i < 2; i++) {
        const nod = Math.sin(time * (1.1 + i * 0.3) + i * 2);
        const stretch = Math.max(0, Math.sin(time * 0.37 + i * 2.4) - 0.88) * 8;
        flock.place(i, HUT.x - 0.28 + i * 0.6, roof - i * 0.05, HUT.z + 0.32, 0.5 - i * 1.3 + nod * 0.14, -1.25 + stretch * (0.9 + Math.sin(time * 16) * 0.4), 0.95);
      }
      const a = time * 0.3;
      flock.place(2, 0.4 + Math.cos(a) * 6, 3.7 + Math.sin(time * 0.7) * 0.4, -3.6 + Math.sin(a) * 4, -a, Math.sin(time * 9) * 0.5, 1.05);

      // Caranguejos andam de lado: um trecho, uma pausa.
      [[-0.5, -3.75, 1.3], [-4.6, -4.4, 0.45]].forEach(([x, z, reach], i) => {
        const k = Math.sin(time * 0.35 + i * 2 + Math.sin(time * 0.7) * 0.8);
        const px = x! + k * reach!;
        walker.place(i, px, floor(px, z!) + Math.abs(Math.sin(time * 9)) * 0.015, z!, 0.1, 0, Math.sin(time * 9) * 0.04, 0.95);
      });

      // O vulto dourado aparece, dá uma volta e some.
      const d = time * 0.95;
      const seen = 0.65 + 0.35 * smoothstep(Math.sin(time * 0.24 + 1.2), -0.5, 0.4);
      legend.swim(loop, d, time, 0.85 * seen);
      const [mx, mz] = loop(d - 1.4);
      const breath = 0.85 + Math.sin(time * 1.2) * 0.15;
      halo.light(0, [mx, 0.24, mz], [2.5, 1.7], 0xffb01f, 0.6 * seen * breath);
      halo.light(1, [LEGEND.x, 0.2, LEGEND.z], [4.6, 2.8], 0xffb01f, 0.12 * breath);
      halo.light(2, [-5.5, 1.5, -4.6], [1.3, 1.3], 0xffb52e, 0.34 * breath, true);
      halo.light(3, [0.9, floor(0.9, -4.2) + 0.3, -4], [1.1, 1.1], 0xff8a2e, 0.45 + Math.sin(time * 5) * 0.06, true);
      beats.forEach(({ lag, side, beat }, i) => {
        const [x, z] = loop(d - lag);
        const shine = Math.max(0, Math.sin(time * 1.3 + beat)) ** 2;
        const size = 0.16 + shine * 0.24;
        // Um punhado sobe devagar, como poeira de sol.
        const rise = i % 3 ? 0 : ((time * 0.25 + beat) % 1.4);
        sparks.light(i, [x + side * 0.9, 0.3 + rise, z + side * 0.5], [size, size], 0xffe48a, shine * (i % 3 ? 1 : 1 - rise / 1.5), true);
      });
    },
  };
};
