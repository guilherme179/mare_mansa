import { CircleGeometry, Color, CylinderGeometry, SphereGeometry } from 'three';
import { PALETTE } from '../../config/palette';
import { createRandom } from '../../core/random';
import { ShapeBuilder, vertexMaterial, type Vec3 } from '../../render/ShapeBuilder';
import { around, lathe, orb, TAU, tube } from '../decorationParts';
import { Flock, mix, sceneGroup, seaFloor, shadeUp, smoothstep, type Floor, type SeaBuilder } from './seaParts';

/** Lombadas de coral: [x, z, raio, altura do topo]. A água do barco e da boia fica livre. */
const MOUNDS: readonly (readonly [number, number, number, number])[] = [
  [5.4, -5.2, 3.5, -0.85], [-3.2, -5.6, 3.1, -0.85], [1, -10, 3.2, -0.8], [9.6, 0.6, 2.9, -0.75], [-6.8, 5.6, 3, -0.85],
  [3.8, 6.6, 2.5, -1], [-9.6, -7.4, 3.2, -0.85], [9.6, -9.6, 3, -0.8], [-4.2, -13.4, 3, -0.85], [4.4, -16, 3, -0.85], [9.4, 6.4, 2.6, -0.9],
];
/** Pedras que saem da água: [x, z, raio]. */
const ROCKS = [[7.6, -2.9, 1], [-5.6, -8.4, 0.85], [-9.4, 4.4, 0.8]] as const;

const floor: Floor = (x, z) => {
  const bumps = Math.sin(x * 0.7 + Math.sin(z * 0.5) * 1.6) * 0.14 + Math.sin(z * 0.9 + x * 0.3) * 0.1;
  const edge = Math.hypot(x / 17, (z + 4) / 21) + Math.sin(Math.atan2(z + 4, x) * 5) * 0.05;
  let y = mix(-1.75 + bumps, -4.6, smoothstep(edge, 0.62, 1.02));
  for (const [mx, mz, r, top] of MOUNDS) y = Math.max(y, mix(top, y, smoothstep(Math.hypot(x - mx, z - mz) / r, 0.12, 1)));
  // A pedra encosta na superfície: a água faz espuma em volta.
  for (const [rx, rz, r] of ROCKS) y = Math.max(y, 0.12 - Math.max(0, Math.hypot(x - rx, z - rz) - r * 1.12) * 1.9);
  return y;
};

type Coral = (b: ShapeBuilder, color: number, tip: number, random: () => number) => void;

/** Cada forma tem perto de uma unidade de altura. */
const CORALS: readonly Coral[] = [
  // Chifre de veado
  (b, color, tip, random) => around(6, (a, i) => {
    const [lean, h] = [0.3 + random() * 0.32, 0.72 + random() * 0.35];
    const point = (k: number, y: number, turn = 0): Vec3 => [Math.cos(a + turn) * lean * k, y, Math.sin(a + turn) * lean * k];
    tube(b, [[0, -0.1, 0], point(0.55, h * 0.45), point(1, h)], [0.13, 0.09, 0.055], color, 2, 4);
    orb(b, 0.08, tip, { at: point(1, h) }, 4, 3);
    if (i % 2) return;
    tube(b, [point(0.55, h * 0.45), point(1.15, h * 0.6, 0.5), point(1.35, h * 0.82, 0.55)], [0.08, 0.065, 0.05], color, 1, 4);
    orb(b, 0.07, tip, { at: point(1.35, h * 0.82, 0.55) }, 4, 3);
  }, random() * TAU),
  // Mesa
  (b, color, tip, random) => {
    const turn: Vec3 = [(random() - 0.5) * 0.3, 0, (random() - 0.5) * 0.3];
    lathe(b, color, [[0.2, -0.1], [0.13, 0.32], [0.62, 0.52], [0.86, 0.6]], 11, { rot: turn });
    lathe(b, tip, [[0.86, 0.6], [0.8, 0.67], [0, 0.6]], 11, { rot: turn });
  },
  // Cérebro
  (b, color, tip) => {
    b.add(new SphereGeometry(0.62, 10, 6), color, { at: [0, 0.2, 0], scale: [1.1, 0.82, 1] });
    for (const s of [-0.5, 0, 0.5]) tube(b, [[-0.52, 0.42, s * 0.7], [-0.2, 0.68, s * 0.8 + 0.08], [0.2, 0.68, s * 0.8 - 0.08], [0.52, 0.42, s * 0.7]], [0.03, 0.05, 0.03], tip, 4, 3);
  },
  // Tubos
  (b, color, tip, random) => around(5, (a, i) => {
    const h = 0.55 + random() * 0.6;
    b.group({ at: [Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24], rot: [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22] }, () => {
      lathe(b, i % 2 ? color : tip, [[0.13, -0.1], [0.2, h], [0.13, h - 0.01]], 7);
      b.add(new CircleGeometry(0.14, 7), 0x6b3b52, { at: [0, h - 0.03, 0], rot: [-Math.PI / 2, 0, 0] });
    });
  }, random()),
  // Leque
  (b, color, tip, random) => b.group({ rot: [0, (random() - 0.5) * 0.9, 0] }, () => {
    b.add(new SphereGeometry(0.62, 9, 5), color, { at: [0, 0.6, 0], scale: [1.05, 0.92, 0.07] });
    around(5, (_, i) => {
      const a = 0.45 + (i / 4) * (Math.PI - 0.9);
      tube(b, [[0, -0.1, 0.02], [Math.cos(a) * 0.3, 0.42 + Math.sin(a) * 0.16, 0.05], [Math.cos(a) * 0.68, 0.6 + Math.sin(a) * 0.58, 0.02]], [0.055, 0.035, 0.02], tip, 2, 3);
    });
  }),
  // Cogumelos
  (b, color, tip, random) => around(3, (a, i) => {
    const [r, h] = [0.28 + random() * 0.14, 0.24 + i * 0.17];
    const [x, z] = [Math.cos(a) * 0.32, Math.sin(a) * 0.32];
    b.add(new CylinderGeometry(0.07, 0.1, h + 0.1, 5, 1, true), tip, { at: [x, h / 2 - 0.05, z] });
    orb(b, r, color, { at: [x, h, z], scale: [1, 0.52, 1] }, 9, 4);
  }),
];

const COLORS = [
  [0xff7f6b, 0xffd9b8], [0xf59a2f, 0xffe08a], [0xe86aa6, 0xffc3dc], [0x9a6fd0, 0xd9c0f5], [0xf5c93f, 0xfff0a8], [0xe5485d, 0xffb0a0], [0x58c2a5, 0xc4f5d9],
] as const;

function starfish(b: ShapeBuilder, at: Vec3, rot: Vec3, size: number, color: number, dots = true): void {
  b.group({ at, rot, scale: [size, size, size] }, () => {
    around(5, (a) => tube(b, [[0, 0.04, 0], [Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3], [Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55]], [0.17, 0.12, 0.03], color, 2, 5));
    if (dots) around(5, (a) => orb(b, 0.035, PALETTE.cream, { at: [Math.cos(a) * 0.24, 0.16, Math.sin(a) * 0.24] }, 4, 2));
  });
}

/** Concha em leque, com os gomos marcados. */
function scallop(b: ShapeBuilder, at: Vec3, rot: Vec3, size: number, color: number, light: number): void {
  b.group({ at, rot, scale: [size, size, size] }, () => around(7, (_, i) => {
    const a = 0.35 + (i / 6) * (Math.PI - 0.7);
    tube(b, [[0, 0, 0], [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.1], [Math.cos(a) * 0.5, Math.sin(a) * 0.52, 0.02]], [0.04, 0.09, 0.1], i % 2 ? color : light, 2, 4);
  }));
}

function reefModel(): ShapeBuilder {
  const b = new ShapeBuilder();
  const random = createRandom(812);
  MOUNDS.forEach(([mx, mz, r], m) => {
    around(m ? 4 : 5, (a, i) => {
      const far = i ? r * (0.34 + random() * 0.3) : 0.1;
      const [x, z] = [mx + Math.cos(a) * far, mz + Math.sin(a) * far];
      if (ROCKS.some(([rx, rz, rr]) => Math.hypot(x - rx, z - rz) < rr + 0.5)) return;
      // Formas e cores se alternam: vizinhos nunca são iguais.
      const [color, tip] = COLORS[(m * 3 + i * 2) % COLORS.length]!;
      const size = (i ? 0.72 : 1) * (0.95 + random() * 0.4);
      // Os do meio quase encostam na superfície.
      const y = floor(x, z);
      const height = i ? size : Math.min(size, (-0.02 - y) / 0.95) + 0.1;
      b.group({ at: [x, y - 0.05, z], scale: [size, height, size], rot: [0, random() * 0.8, 0] }, () => CORALS[(m + i * 5) % CORALS.length]!(b, color, tip, random));
    }, random() * TAU);
  });

  // Pedras com concha e estrela.
  for (const [x, z, r] of ROCKS) {
    b.blob(r, 0xb9ad9d, { at: [x, 0, z], scale: [1.15, 0.72, 1] }, 0.16, 2);
    b.blob(r * 0.55, 0x9a9187, { at: [x + r * 0.85, -0.1, z + r * 0.4] }, 0.16, 1);
    b.blob(r * 0.5, 0x7fb06a, { at: [x - r * 0.2, r * 0.52, z - r * 0.15], scale: [1.3, 0.3, 1] }, 0.1, 1);
  }
  scallop(b, [7.45, 0.52, -2.35], [-0.75, 0, 0.15], 0.78, 0xf08aa0, 0xffd3cf);
  starfish(b, [8.15, 0.52, -2.55], [0.7, 0.3, -0.35], 0.62, 0xf5823a);
  scallop(b, [-5.55, 0.42, -7.95], [-0.75, 0, -0.2], 0.66, 0xf5bd45, 0xfff0c9);
  starfish(b, [-9.3, 0.44, 4.95], [0.7, 0, 0], 0.55, 0xe5485d);
  // Estrelas e conchas pousadas na areia.
  for (const [x, z, size, color] of [[-2.9, 0.4, 0.95, 0xe5485d], [6.4, 3.4, 0.85, 0xf5823a], [-3.4, 7.2, 0.8, 0x8d6bd0], [0.6, 4.6, 0.7, 0xf5bd45]] as const) starfish(b, [x, floor(x, z) + 0.04, z], [0, x, 0], size, color, false);

  // Ostra gigante aberta, com a pérola.
  b.group({ at: [-0.9, floor(-0.9, 5.6) + 0.1, 5.8], rot: [0, 0.35, 0] }, () => {
    scallop(b, [0, 0, 0], [-1.45, 0, 0], 1.5, 0x9a6fd0, 0xc9a8ee);
    scallop(b, [0, 0.12, -0.12], [-0.35, 0, 0], 1.5, 0x9a6fd0, 0xc9a8ee);
    orb(b, 0.2, 0xfffaf0, { at: [0, 0.26, 0.28] }, 10, 7);
  });
  return b;
}

/** Peixinho visto de cima, com a cabeça em +z. */
function minnow(body: number, stripe: number, fin: number): ShapeBuilder {
  const b = new ShapeBuilder();
  orb(b, 0.2, body, { scale: [0.6, 0.9, 1.35] }, 7, 5);
  for (const z of [-0.1, 0.07]) b.add(new CylinderGeometry(0.17, 0.17, 0.05, 7, 1, true), stripe, { at: [0, 0, z], rot: [Math.PI / 2, 0, 0], scale: [0.68, 1, 1.02] });
  b.cone(0.15, 0.2, fin, { at: [0, 0, -0.32], rot: [Math.PI / 2, 0, 0], scale: [0.35, 1, 1] }, 4);
  b.cone(0.07, 0.2, fin, { at: [0, 0.16, -0.04], rot: [-0.5, 0, 0], scale: [0.4, 1, 1.5] }, 4);
  return b;
}

function anemone(): ShapeBuilder {
  const b = new ShapeBuilder();
  const random = createRandom(31);
  b.cylinder(0.26, 0.2, 0.24, 0xe9d8ff, { at: [0, 0.08, 0] }, 9);
  for (const [count, r, h] of [[7, 0.24, 0.52], [4, 0.1, 0.66]] as const) {
    around(count, (a) => {
      const [c, s, k] = [Math.cos(a), Math.sin(a), 1.9 + random() * 0.5];
      tube(b, [[c * r, 0.16, s * r], [c * r * k, h * 0.7, s * r * k], [c * r * (k + 0.35), h, s * r * (k + 0.35)]], [0.065, 0.06, 0.05], 0xffffff, 2, 3);
      orb(b, 0.08, 0xffe3ef, { at: [c * r * (k + 0.35), h, s * r * (k + 0.35)] }, 4, 3);
    }, r * 3);
  }
  return b;
}

/** Tartaruga sem as nadadeiras, que batem à parte. */
function turtle(): ShapeBuilder {
  const b = new ShapeBuilder();
  orb(b, 0.52, 0x4d8f5c, { scale: [0.88, 0.42, 1.08] }, 10, 6);
  orb(b, 0.55, 0xd9c98a, { at: [0, -0.05, 0], scale: [0.9, 0.2, 1.1] }, 12, 5);
  orb(b, 0.17, 0x7fb85f, { at: [0, 0.18, 0.02], scale: [1, 0.35, 1.1] }, 6, 4);
  around(6, (a) => orb(b, 0.13, 0x7fb85f, { at: [Math.sin(a) * 0.27, 0.13, Math.cos(a) * 0.33], scale: [1, 0.35, 1.1] }, 6, 4), 0.52);
  orb(b, 0.17, 0x9ec873, { at: [0, 0.03, 0.68], scale: [0.85, 0.75, 1.15] }, 8, 6);
  for (const s of [-1, 1]) orb(b, 0.03, 0x2f2a28, { at: [s * 0.11, 0.09, 0.76] }, 5, 3);
  return b;
}

const ANEMONES = [[-1.6, -4.4, 0.95], [3.4, -4, 1.1], [-3.4, -7.6, 1], [7.4, -5.6, 1], [2.8, -8.6, 1.05], [8.2, 1.8, 0.95], [-5, 4.6, 1], [5, 5.4, 0.9], [-0.8, -11, 1]] as const;
const TENTACLES = [0xff8fb8, 0xb58cf0, 0x7fe0c0, 0xffb36b].map((c) => new Color(c));

/**
 * Peixe vivo de cor: a água por cima deixaria o amarelo marrom. Ele é desenhado rente à superfície,
 * deslocado na direção da câmera, e aparece no mesmo ponto da tela, só um pouco transparente.
 */
const swimMaterial = vertexMaterial.clone();
swimMaterial.transparent = true;
swimMaterial.opacity = 0.84;

const SCHOOL = 13;
const PAIRS = 5;

/** Recife dos corais: água de vidro sobre um jardim colorido. */
export const reef: SeaBuilder = (spot) => {
  const patch = new Color();
  const sand = seaFloor([38, 45], -4, 1.3, floor, (c, x, z, y) => {
    c.setHex(0xfff6e2);
    c.lerp(patch.setHex(0xf0b8b0), smoothstep(y, -1.5, -0.9) * 0.6);
    c.lerp(patch.setHex(0x8fbf8a), smoothstep(Math.sin(x * 0.8 + Math.sin(z * 0.6) * 2) * Math.sin(z * 0.75 + 1), 0.45, 0.9) * 0.5);
    c.lerp(patch.setHex(0x2b8fae), smoothstep(-y, 2.1, 4));
  });
  const corals = reefModel().build('corals');
  shadeUp(corals.geometry, -1.8, -0.5, 0.85, 1.42);

  const anemones = new Flock('anemones', anemone().build().geometry, ANEMONES.length);
  ANEMONES.forEach((_, i) => anemones.tint(i, TENTACLES[i % TENTACLES.length]!));
  const school = new Flock('school', minnow(0xffd02e, 0x2f4a68, 0xffb02e).build().geometry, SCHOOL, swimMaterial);
  const blues = new Flock('blues', minnow(0x2f7fe0, 0x1b4fa8, 0xffd23f).build().geometry, PAIRS, swimMaterial);
  const shell = new Flock('turtle', turtle().build().geometry, 1);
  shell.mesh.castShadow = true;
  const flippers = new Flock('flippers', orb(new ShapeBuilder(), 0.3, 0x86b866, { at: [0.3, 0, -0.06], scale: [1.15, 0.16, 0.5], rot: [0, 0.35, 0] }).build().geometry, 4);

  const random = createRandom(77);
  const members = Array.from({ length: SCHOOL }, () => ({ lag: random() * 2.1, out: (random() - 0.5) * 1.3, deep: random() * 0.35, beat: random() * TAU }));
  return {
    object: sceneGroup('reef', spot, sand, corals, anemones.mesh, school.mesh, blues.mesh, shell.mesh, flippers.mesh),
    water: {
      center: spot.view, extent: 26, floor, shallow: 0x4fe3d6, deep: 0x1391b8, foam: PALETTE.water.foam,
      fade: [4.4, 5.4], opacity: [0.13, 0.97], caustics: 0.24, glints: 0.14,
    },
    update(time) {
      ANEMONES.forEach(([x, z, size], i) => {
        const sway = time * 0.9 + x * 0.6;
        anemones.place(i, x, floor(x, z) - 0.06, z, i, Math.sin(sway) * 0.16, Math.cos(sway * 0.8) * 0.16, size);
      });
      // O cardume roda junto, cada um no seu passo, fora do caminho da linha e do peixe que vem à isca.
      members.forEach(({ lag, out, deep, beat }, i) => {
        const a = time * 0.34 - lag;
        const r = 2 + out;
        school.place(i, -1.5 + Math.cos(a) * r * 1.1, -0.16 - deep * 0.4 + Math.sin(time * 0.8 + beat) * 0.04, -8.2 + Math.sin(a) * r * 0.72, -a + Math.sin(time * 6 + beat) * 0.2, 0, 0, 1.05);
      });
      for (let i = 0; i < PAIRS; i++) {
        const a = -time * 0.22 - i * 0.24;
        const r = 2 + (i % 2) * 0.5;
        blues.place(i, 4.6 + Math.cos(a) * r * 1.5, -0.14 - (i % 3) * 0.08, 5.6 + Math.sin(a) * r * 0.6, Math.PI - a + Math.sin(time * 5 + i) * 0.18, 0, 0, 1.25);
      }
      // A tartaruga dá a volta larga em torno do barco.
      const a = time * 0.085 + 2.4;
      const [x, z] = [0.8 + Math.cos(a) * 7.2, -0.6 + Math.sin(a) * 6.9];
      const turn = Math.atan2(-Math.sin(a) * 7.2, Math.cos(a) * 6.9);
      const y = -0.36 + Math.sin(time * 0.5) * 0.08;
      shell.place(0, x, y, z, turn, Math.sin(time * 0.9) * 0.06, 0, 1.15);
      const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
      [[1, 0.36, 1.2], [-1, 0.36, 1.2], [1, -0.42, 0.7], [-1, -0.42, 0.7]].forEach(([side, along, size], i) => {
        const [px, pz] = [side! * 0.4 * 1.15, along! * 1.15];
        const flap = Math.sin(time * 1.4 + (i > 1 ? 1.6 : 0)) * 0.5;
        flippers.place(i, x + px * cos + pz * sin, y - 0.03, z - px * sin + pz * cos, turn + (side! > 0 ? 0 : Math.PI), 0, flap, size!, 1, side! > 0 ? size! : -size!);
      });
    },
  };
};
