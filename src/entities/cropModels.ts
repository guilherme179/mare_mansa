import { BufferGeometry, CylinderGeometry, Float32BufferAttribute } from 'three';
import { PALETTE } from '../config/palette';
import type { CropId } from '../data/crops';
import { ShapeBuilder, type Vec3 } from '../render/ShapeBuilder';

/** Broto, meia altura, quase lá e pronta para colher. */
export const STAGES = 4;

const SOIL = 0xa0663f;
const SOIL_LIGHT = 0xc08457;
// Verdes mais claros que os das árvores: a planta precisa saltar da terra e da grama.
const GREEN = 0x74c94e;
const GREEN_LIGHT = 0xa5e25f;
const GREEN_DARK = 0x4fa54a;
const TOMATO = 0xff4630;
const LIME = 0xe6f74f;
const ROOT = 0xcf935c;

/** Folha pontuda deitada no eixo x, com a face para cima. Cada trecho gasta 4 triângulos. */
export function leaf(length: number, width: number, rise: number, drop: number, segments = 1): BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  if (segments === 1) {
    position.push(0, 0, 0, length * 0.5, rise, width / 2, length * 0.5, rise, -width / 2, length, -drop, 0);
    index.push(0, 1, 3, 0, 3, 2);
  } else {
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const y = rise * 4 * t * (1 - t) - drop * t * t;
      const half = (width / 2) * Math.sin(Math.PI * (0.12 + 0.88 * t));
      // A nervura fica mais alta que as bordas.
      position.push(length * t, y, 0, length * t, y - half * 0.6, half, length * t, y - half * 0.6, -half);
      if (i === segments) continue;
      const [a, b] = [i * 3, i * 3 + 3];
      index.push(a, a + 1, b + 1, a, b + 1, b, a, b, b + 2, a, b + 2, a + 2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Bolinha de 20 triângulos: na distância do jogo é redonda. */
const fruit = (b: ShapeBuilder, radius: number, color: number, at: Vec3, scale: Vec3 = [1, 1, 1]): ShapeBuilder =>
  b.blob(radius, color, { at, scale }, 0, 0);

const puff = (b: ShapeBuilder, radius: number, color: number, at: Vec3, scale: Vec3 = [1, 1, 1], rot: Vec3 = [0, 0, 0]): ShapeBuilder =>
  b.blob(radius, color, { at, scale, rot }, 0.16, 1);

const stick = (b: ShapeBuilder, radius: number, height: number, color: number, [x, y, z]: Vec3, rot: Vec3 = [0, 0, 0]): ShapeBuilder =>
  b.cylinder(radius * 0.75, radius, height, color, { at: [x, y + height / 2, z], rot }, 4);

/** Folhas em roda, saindo de um ponto. */
function rosette(b: ShapeBuilder, at: Vec3, count: number, length: number, width: number, colors: readonly number[], { rise = 0.1, drop = 0, turn = 0, tilt = 0, segments = 1 } = {}): void {
  for (let i = 0; i < count; i++) {
    const a = turn + (i / count) * Math.PI * 2;
    b.add(leaf(length, width, rise * length, drop, segments), colors[i % colors.length]!, { at, rot: [0, a, tilt] });
  }
}

const SPOTS = [[-0.27, 0.2], [0.29, 0.24], [0.02, -0.25]] as const;

type CropModel = (b: ShapeBuilder, stage: number) => void;

const tomato: CropModel = (b, stage) => {
  for (const [i, [x, z]] of SPOTS.entries()) {
    if (stage === 0) {
      rosette(b, [x, 0.12, z], 4, 0.22, 0.15, [GREEN, GREEN_LIGHT], { rise: 0.6, turn: i });
      continue;
    }
    const height = [0, 0.36, 0.62, 0.7][stage]!;
    stick(b, 0.032, 1.05, PALETTE.woodLight, [x, 0.05, z]);
    puff(b, 0.21 + stage * 0.02, i % 2 ? GREEN_DARK : GREEN, [x, 0.1 + height / 2, z], [1.05, height * 1.9, 1.05], [0, i * 1.3, 0]);
    if (stage < 2) continue;
    // Frutos do lado da câmera, onde se veem.
    const spots = [[0.15, 0.64], [-0.85, 0.38], [1.1, 0.36]] as const;
    for (const [a, y] of spots.slice(0, i === 2 ? 2 : 3)) {
      const turn = a + i * 0.35 - 0.3;
      fruit(b, stage === 3 ? 0.14 : 0.08, stage === 3 ? TOMATO : 0xd5e27a, [x + Math.sin(turn) * 0.23, y, z + Math.cos(turn) * 0.23]);
    }
  }
};

const cilantro: CropModel = (b, stage) => {
  const clumps = [[-0.31, 0.28], [0.31, 0.28], [0, 0], [-0.32, -0.3], [0.32, -0.28]] as const;
  for (const [i, [x, z]] of clumps.entries()) {
    const size = [0.17, 0.26, 0.34, 0.38][stage]!;
    const y = [0.12, 0.2, 0.28, 0.33][stage]!;
    const greens = i % 2 ? [GREEN_LIGHT, GREEN] : [GREEN, GREEN_LIGHT];
    if (stage > 1) fruit(b, size * 0.6, GREEN_DARK, [x, y * 0.75, z]);
    // Folhinhas arrepiadas em duas camadas.
    rosette(b, [x, y * 0.55, z], stage ? 7 : 4, size, size * 0.7, greens, { rise: 0.55, turn: i });
    if (stage) rosette(b, [x, y, z], 6, size * 0.72, size * 0.66, [...greens].reverse(), { rise: 0.7, turn: i + 0.4, tilt: 0.45 });
    if (stage === 3) for (const [dx, dz] of [[0.06, 0.06], [-0.1, -0.08]] as const) fruit(b, 0.075, PALETTE.white, [x + dx, 0.62 + dx * 0.4, z + dz], [1.1, 0.6, 1.1]);
  }
};

const cassava: CropModel = (b, stage) => {
  if (stage === 0) {
    // A maniva: um toco de caule com as primeiras folhas.
    for (const [i, [x, z]] of SPOTS.entries()) {
      stick(b, 0.05, 0.24, ROOT, [x, 0.06, z], [0, 0, 0.25 - i * 0.2]);
      rosette(b, [x, 0.3, z], 4, 0.2, 0.11, [GREEN], { rise: 0.4, turn: i });
    }
    return;
  }
  const height = [0, 0.42, 0.78, 0.98][stage]!;
  const spots = stage === 3 ? ([[-0.3, 0], [0.32, 0.02], [0.02, -0.34]] as const) : SPOTS;
  for (const [i, [x, z]] of spots.entries()) {
    const h = height * (1 - i * 0.07);
    stick(b, 0.045, h, 0xb85a42, [x, 0.06, z]);
    // Folhas abertas como mão, cada uma no seu cabo.
    const hands = stage === 1 ? 3 : 4;
    for (let k = 0; k < hands; k++) {
      const a = i * 0.9 + (k / hands) * Math.PI * 2;
      const reach = 0.16;
      const at: Vec3 = [x + Math.cos(a) * reach, h + 0.06 - (k % 2) * 0.16, z - Math.sin(a) * reach];
      for (let f = -2; f <= 2; f++) {
        b.add(leaf(0.36 - Math.abs(f) * 0.04, 0.13, 0.05, 0.1), k % 2 ? GREEN_DARK : GREEN, { at, rot: [0, a + f * 0.62, 0] });
      }
    }
  }
  if (stage < 3) return;
  // Raízes aparecendo na terra, com a ponta cortada e branca.
  for (const [x, z, turn] of [[0, 0.5, 0.15], [0.42, 0.4, -0.5], [-0.42, 0.42, 0.6]] as const) {
    const lean = 1.3;
    b.cylinder(0.05, 0.13, 0.42, ROOT, { at: [x, 0.17, z], rot: [0, turn + Math.PI / 2, lean] }, 6);
    b.cylinder(0.05, 0.09, 0.02, PALETTE.cream, { at: [x + Math.sin(turn) * 0.21, 0.115, z + Math.cos(turn) * 0.21], rot: [0, turn + Math.PI / 2, lean] }, 6);
  }
};

const lime: CropModel = (b, stage) => {
  if (stage === 0) {
    stick(b, 0.03, 0.26, GREEN_DARK, [0, 0.06, 0]);
    rosette(b, [0, 0.2, 0], 4, 0.24, 0.15, [GREEN_DARK], { rise: 0.3 });
    rosette(b, [0, 0.31, 0], 3, 0.2, 0.13, [GREEN], { rise: 0.7, turn: 0.5 });
    return;
  }
  const k = [0, 0.55, 0.88, 1.05][stage]!;
  stick(b, 0.1 * k, 0.6 * k, PALETTE.wood, [0, 0.05, 0]);
  puff(b, 0.44 * k, 0x4b9c4f, [0, 0.82 * k, 0], [1.12, 0.88, 1]);
  puff(b, 0.31 * k, GREEN_DARK, [0.24 * k, 1.05 * k, 0.02]);
  if (stage > 1) puff(b, 0.27 * k, GREEN, [-0.24 * k, 1.06 * k, 0.05]);
  if (stage < 2) return;
  const spots = [[-0.36, 0.74, 0.3], [0, 0.68, 0.45], [0.38, 0.76, 0.3], [-0.16, 0.98, 0.36], [0.21, 0.98, 0.36], [0.38, 1.24, 0.16], [-0.33, 1.24, 0.18]] as const;
  for (const [x, y, z] of spots) fruit(b, stage === 3 ? 0.12 : 0.06, stage === 3 ? LIME : GREEN_LIGHT, [x * k, y * k, z * k], [1, 1.15, 1]);
};

const coconut: CropModel = (b, stage) => {
  if (stage === 0) {
    // O coco deitado brotando.
    puff(b, 0.19, PALETTE.wood, [0, 0.15, 0], [1.25, 0.9, 1]);
    rosette(b, [0.02, 0.24, 0], 3, 0.38, 0.16, [GREEN, GREEN_LIGHT], { rise: 0.35, tilt: 0.8, turn: 0.6 });
    return;
  }
  const height = [0, 0.3, 0.68, 0.88][stage]!;
  // Tronco em anéis, levemente curvo.
  for (let i = 0; i < stage; i++) {
    const t = i / stage;
    b.cylinder(0.08, 0.13 - t * 0.02, height / stage + 0.03, i % 2 ? PALETTE.rope : 0xe3cda0, { at: [0.12 * t * t, 0.05 + (i + 0.5) * (height / stage), 0] }, 6);
  }
  const top: Vec3 = [0.08, height + 0.08, 0];
  const size = [0, 0.44, 0.64, 0.74][stage]!;
  // Sem folha apontada para a câmera: ali ficam os cocos.
  const fronds = stage === 1 ? 5 : 7;
  for (let i = 0; i < fronds; i++) {
    const a = -0.95 + (i / (fronds - 1)) * (Math.PI + 1.9);
    b.add(leaf(size, 0.28, size * 0.36, size * 0.34, 3), i % 2 ? GREEN_LIGHT : GREEN, { at: top, rot: [0, a, 0] });
  }
  if (stage > 1) rosette(b, [top[0], top[1] + 0.03, 0], 3, size * 0.6, 0.22, [GREEN_LIGHT], { rise: 0.6, segments: 2, turn: 0.5, tilt: 0.35 });
  if (stage < 2) return;
  for (const [x, y, z] of [[-0.15, -0.1, 0.14], [0.15, -0.1, 0.15], [0, -0.24, 0.17]] as const) {
    b.blob(stage === 3 ? 0.16 : 0.085, stage === 3 ? 0xb5622a : GREEN_LIGHT, { at: [top[0] + x, top[1] + y, z], scale: [1, 1.12, 1] }, 0, 1);
  }
};

const CROP_MODELS: Record<CropId, CropModel> = { tomate: tomato, coentro: cilantro, mandioca: cassava, limao: lime, coco: coconut };

/** Altura do volume de toque da planta crescida; as copas mais altas passam um pouco dela. */
export const CROP_HEIGHT: Record<CropId, number> = { tomate: 0.95, coentro: 0.6, mandioca: 0.95, limao: 1.1, coco: 1.1 };

function geometryOf(draw: (b: ShapeBuilder) => void): BufferGeometry {
  const b = new ShapeBuilder();
  draw(b);
  return b.build().geometry;
}

export const cropGeometry = (id: CropId, stage: number): BufferGeometry => geometryOf((b) => CROP_MODELS[id](b, stage));

/** Terra revirada, com três leiras. */
export const bedGeometry = (): BufferGeometry =>
  geometryOf((b) => {
    b.box([1.2, 0.14, 1.22], SOIL, { at: [0, 0.03, 0] }, 0.07);
    for (const z of [-0.36, 0, 0.36]) {
      // Só a metade de cima, sem tampas.
      const ridge = new CylinderGeometry(0.14, 0.14, 1.06, 3, 1, true, -Math.PI / 2, Math.PI);
      b.add(ridge.rotateX(-Math.PI / 2).rotateY(Math.PI / 2), SOIL_LIGHT, { at: [0, 0.07, z], scale: [1, 0.75, 1] });
    }
  });

/** Terreno ainda fechado: só a grama e uma estaca com um pano. */
export const stakeGeometry = (): BufferGeometry =>
  geometryOf((b) => {
    stick(b, 0.055, 0.5, PALETTE.woodLight, [0, -0.02, 0], [0, 0, 0.08]);
    b.box([0.26, 0.16, 0.02], PALETTE.cream, { at: [0.11, 0.38, 0.03], rot: [0, 0, -0.12] }, 0);
  });
