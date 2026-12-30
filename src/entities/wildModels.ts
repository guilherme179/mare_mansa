import { BufferAttribute, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DoubleSide, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three';
import type { AreaId } from '../config/areas';
import { PALETTE } from '../config/palette';
import { HAMMOCK, POND, SCENERY } from '../config/scenery';
import { ShapeBuilder, vertexMaterial, type PartOptions, type Vec3 } from '../render/ShapeBuilder';
import { terrainHeight } from '../world/terrain';
import { GOLD, pennant } from './buildingParts';
import { leaf } from './cropModels';
import { gunwale, hullBand, type HullShape } from './hull';

const TAU = Math.PI * 2;
const { leaf: LEAF, leafLight: LEAF_LIGHT, pine: PINE, grassDark: MOSS, pink: PINK, white: WHITE, cream: CREAM, stone: STONE, stoneDark: STONE_DARK, woodDark: WOOD_DARK, wood: WOOD, woodLight: WOOD_LIGHT, sand: SAND } = PALETTE;
const BARK = 0x8d5f41;
const HOLLOW = 0x3d2820;
const LEAF_DEEP = 0x4b9a52;
const PALM_BARK = 0xb98a5c;
const BRASS = 0xe2a63a;
const BRASS_DARK = 0xb87a2c;

type Draw = (b: ShapeBuilder) => void;

export type PlantKind = 'tree' | 'paleTree' | 'goldTree' | 'pinkTree' | 'pine' | 'palm' | 'bush' | 'bloomBush' | 'fern' | 'rock';
export type WildModel = PlantKind | 'stump' | 'logs';

const around = (count: number, draw: (angle: number, index: number) => void, turn = 0): void => {
  for (let i = 0; i < count; i++) draw(turn + (i / count) * TAU, i);
};

/** Bolha de 80 triângulos, ou de 20 com `detail` 0. */
const puff = (b: ShapeBuilder, radius: number, color: number, at: Vec3, scale: Vec3 = [1, 0.86, 1], detail = 1): ShapeBuilder => b.blob(radius, color, { at, scale }, 0.08, detail);

const dot = (b: ShapeBuilder, radius: number, color: number, at: Vec3, o: PartOptions = {}, w = 7, h = 4): ShapeBuilder => b.add(new SphereGeometry(radius, w, h), color, { at, ...o });

/** Tubo por pontos, de grossura variável: raízes, galhos, cipós. */
function tube(b: ShapeBuilder, points: readonly Vec3[], radii: readonly number[], color: number, segments = 5, sides = 5): void {
  const g = new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), segments, 1, sides);
  const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')];
  for (let i = 0; i < p.count; i++) {
    const t = (Math.floor(i / (sides + 1)) / segments) * (radii.length - 1);
    const k = Math.min(radii.length - 2, Math.floor(t));
    const less = 1 - (radii[k]! + (radii[k + 1]! - radii[k]!) * (t - k));
    p.setXYZ(i, p.getX(i) - n.getX(i) * less, p.getY(i) - n.getY(i) * less, p.getZ(i) - n.getZ(i) * less);
  }
  b.add(g, color);
}

const trunk = (b: ShapeBuilder, top: number, bottom: number, height: number, color: number): ShapeBuilder =>
  b.add(new CylinderGeometry(top, bottom, height, 6, 1, true), color, { at: [0, height / 2 - 0.1, 0] });

const crown = (dark: number, light: number): Draw => (b) => {
  const mid = new Color(dark).lerp(new Color(light), 0.5).getHex();
  trunk(b, 0.15, 0.27, 1.8, BARK);
  puff(b, 1.08, dark, [0, 2.2, 0], [1, 0.88, 1]);
  puff(b, 0.76, light, [0.55, 2.35, 0.3]);
  puff(b, 0.72, mid, [-0.6, 2.2, 0.32]);
  puff(b, 0.78, mid, [-0.08, 2.85, -0.12]);
};

const cone = (b: ShapeBuilder, radius: number, height: number, color: number, y: number, turn = 0): ShapeBuilder =>
  b.add(new CylinderGeometry(0, radius, height, 9, 1, true), color, { at: [0, y, 0], rot: [0, turn, 0] });

/** Folha larga e arqueada, em leque a partir do chão ou do topo do tronco. */
const fronds = (b: ShapeBuilder, count: number, at: Vec3, length: number, width: number, rise: number, drop: number, colors: readonly [number, number], segments: number, turn = 0): void =>
  around(count, (a, i) => b.add(leaf(length * (i % 2 ? 1 : 0.88), width, rise, i % 2 ? drop : drop * 0.4, segments), colors[i % 2]!, { at, rot: [0, a, 0] }), turn);

function palm(b: ShapeBuilder): void {
  const [height, lean] = [3.3, 0.55];
  const parts = 5;
  const x = (t: number): number => lean * t ** 2;
  for (let i = 0; i < parts; i++) {
    const [t0, t1] = [i / parts, (i + 1) / parts];
    b.add(new CylinderGeometry(0.11, 0.17 - t0 * 0.04, height / parts + 0.06, 6, 1, true), i % 2 ? PALM_BARK : 0xa07248, {
      at: [(x(t0) + x(t1)) / 2, ((t0 + t1) * height) / 2 - 0.05, 0], rot: [0, 0, -Math.atan2(x(t1) - x(t0), height / parts)],
    });
  }
  fronds(b, 9, [lean, height, 0], 1.55, 0.5, 0.46, 0.75, [LEAF_LIGHT, LEAF], 3);
  around(3, (a) => dot(b, 0.13, WOOD_DARK, [lean + Math.cos(a) * 0.15, height - 0.12, Math.sin(a) * 0.15]), 0.6);
}

const bush = (flower?: number): Draw => (b) => {
  puff(b, 0.72, LEAF_DEEP, [0, 0.5, 0], [1, 0.95, 1]);
  puff(b, 0.5, LEAF, [0.55, 0.34, 0.24], [1, 0.9, 1], 0);
  puff(b, 0.46, LEAF_LIGHT, [-0.5, 0.36, 0.26], [1, 0.9, 1], 0);
  if (flower === undefined) return;
  for (const [x, y, z] of [[0.1, 1.08, 0.25], [-0.36, 0.92, 0.42], [0.44, 0.84, 0.46], [-0.02, 0.7, 0.68], [0.56, 0.5, 0.62]] as const) dot(b, 0.11, flower, [x, y, z], {}, 5, 3);
};

function log(b: ShapeBuilder, at: Vec3, radius: number, length: number, color: number): void {
  b.add(new CylinderGeometry(radius, radius, length, 7, 1, true), color, { at, rot: [Math.PI / 2, 0, 0] });
  for (const side of [1, -1]) b.add(new CircleGeometry(radius, 7), WOOD_LIGHT, { at: [at[0], at[1], at[2] + (side * length) / 2], rot: [0, side > 0 ? 0 : Math.PI, 0] });
}

const WILD_MODELS: Record<WildModel, Draw> = {
  tree: crown(LEAF_DEEP, LEAF),
  paleTree: crown(LEAF, LEAF_LIGHT),
  // Ipês: a mata chama o jogador pela cor.
  goldTree: crown(0xf0b52f, 0xffd45c),
  pinkTree: crown(0xe07fa6, 0xf6a8c4),
  pine(b) {
    trunk(b, 0.14, 0.22, 1, WOOD_DARK);
    cone(b, 1.08, 1.45, PINE, 1.3);
    cone(b, 0.88, 1.3, PINE, 2.05, 0.4);
    cone(b, 0.66, 1.15, 0x4a9a63, 2.75, 0.8);
    cone(b, 0.42, 0.95, LEAF, 3.4, 0.2);
  },
  palm,
  bush: bush(),
  bloomBush: bush(PINK),
  fern(b) {
    fronds(b, 7, [0, 0.05, 0], 1.05, 0.42, 0.5, 0.15, [LEAF_LIGHT, LEAF], 2);
    fronds(b, 4, [0, 0.1, 0], 0.75, 0.34, 0.75, -0.35, [LEAF_LIGHT, LEAF_LIGHT], 2, 0.5);
  },
  rock(b) {
    b.blob(0.72, STONE, { at: [0, 0.22, 0], scale: [1.2, 0.8, 1] }, 0.16, 1);
    b.blob(0.36, STONE_DARK, { at: [0.8, 0.1, 0.3] }, 0.16, 0);
    puff(b, 0.3, MOSS, [-0.3, 0.68, 0.1], [1.3, 0.35, 1], 0);
  },
  stump(b) {
    b.add(new CylinderGeometry(0.22, 0.32, 0.42, 6, 1, true), BARK, { at: [0, 0.14, 0] });
    b.add(new CircleGeometry(0.22, 6), WOOD_LIGHT, { at: [0, 0.35, 0], rot: [-Math.PI / 2, 0, 0] });
    b.add(new CircleGeometry(0.11, 5), WOOD, { at: [0, 0.36, 0], rot: [-Math.PI / 2, 0, 0] });
    around(3, (a) => b.add(new CylinderGeometry(0, 0.12, 0.4, 3, 1, true), BARK, { at: [Math.cos(a) * 0.32, 0.06, Math.sin(a) * 0.32], rot: [0, -a, -1.1] }), 0.5);
  },
  logs(b) {
    for (const [x, y, k] of [[-0.42, 0.18, 0], [0, 0.18, 1], [0.42, 0.18, 0], [-0.21, 0.52, 1], [0.21, 0.52, 0], [0, 0.86, 1]] as const) log(b, [x, y, k * 0.08], 0.2, 1.5 - k * 0.12, k ? BARK : WOOD_DARK);
  },
};

/** Altura até onde a luz clareia as folhas; embaixo fica a sombra da mata. */
const SHADED: Partial<Record<WildModel, number>> = { tree: 3, paleTree: 3, goldTree: 3, pinkTree: 3, pine: 3, palm: 2.4, bush: 0.95, bloomBush: 0.95, fern: 0.6 };

/** Escurece por baixo, como a luz dentro da mata. */
function shade(g: BufferGeometry, height: number): BufferGeometry {
  const [p, c] = [g.getAttribute('position'), g.getAttribute('color') as BufferAttribute];
  for (let i = 0; i < p.count; i++) {
    const k = 0.6 + 0.5 * Math.min(1, Math.max(0, p.getY(i) / height)) ** 1.4;
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * Math.min(1, k + 0.06));
  }
  return g;
}

/** A sombra vale dos dois lados: as folhas são finas e as plantas da mata só têm o lado da câmera. */
export const wildMaterial = vertexMaterial.clone();
wildMaterial.shadowSide = DoubleSide;

export const wildModel = (id: WildModel): BufferGeometry => {
  const b = new ShapeBuilder();
  WILD_MODELS[id](b);
  const { geometry } = b.build(id);
  return SHADED[id] ? shade(geometry, SHADED[id]) : geometry;
};

/** Desenha no ponto [u, v] do mapa, com os pés no chão. */
const onGround = (b: ShapeBuilder, u: number, v: number, turn: number, draw: () => void): ShapeBuilder => b.group({ at: [u, terrainHeight(u, v), v], rot: [0, turn, 0] }, draw);

const WRECK: HullShape = { length: 4.3, beam: 1.9, depth: 0.95, sheer: 0.42 };

/** Tira do casco as tábuas que faltam, em volta de um ponto do costado. */
function pierce(g: BufferGeometry, side: number, z: number, y: number, width: number, height: number): BufferGeometry {
  const p = g.getAttribute('position');
  const kept: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    const [cx, cy, cz] = [0, 1, 2].map((k) => (p.getComponent(i, k) + p.getComponent(i + 1, k) + p.getComponent(i + 2, k)) / 3) as Vec3;
    if (cx * side > 0 && Math.abs(cz - z) < width / 2 && Math.abs(cy - y) < height / 2) continue;
    kept.push(i, i + 1, i + 2);
  }
  g.setIndex(kept);
  return g;
}

/** O mesmo casco visto por dentro: faces e normais ao contrário. */
function inside(g: BufferGeometry): BufferGeometry {
  const index = g.index!;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    index.setX(i, index.getX(i + 1));
    index.setX(i + 1, a);
  }
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

/** Barco velho, de costado furado, que a maré deixou na areia. */
function wreck(b: ShapeBuilder): void {
  puff(b, 1.4, SAND, [-0.2, -0.3, 0.1], [1.45, 0.3, 0.8]);
  puff(b, 0.8, SAND, [1.4, -0.12, 0.4], [1.3, 0.32, 0.8]);
  // A areia já entrou nele.
  puff(b, 0.9, 0xe6c78a, [0.1, 0.28, 0.05], [1.65, 0.3, 0.62]);
  // Um pouco deitado para a frente: do alto dá para ver o convés.
  b.group({ at: [0, 0.74, 0], rot: [0.2, Math.PI / 2 - 0.14, 0.04] }, () => {
    const bands = [[0, 0.5, 0x6d8f83], [0.5, 0.78, 0x7fb3a6], [0.78, 1, 0xe8d8b4]] as const;
    for (const [from, to, color] of bands) {
      const band = (): BufferGeometry => pierce(hullBand(WRECK, from, to, 14, 2), -1, -0.35, -0.42, 1.15, 0.5);
      b.add(band(), color);
      b.add(inside(band()), from ? 0x8a5f43 : WOOD_DARK);
    }
    for (const side of [-1, 1]) {
      const rim = Array.from({ length: 8 }, (_, i): Vec3 => { const g = gunwale(WRECK, i / 7); return [side * g.x, g.y + 0.02, g.z]; });
      tube(b, rim, [0.075, 0.075], WOOD_LIGHT, 9, 4);
    }
    // Cavernas à mostra no furo e bancos soltos.
    for (const z of [-0.75, -0.35, 0.05]) tube(b, [[-0.93, 0.05, z], [-0.84, -0.42, z], [-0.5, -0.8, z]], [0.05, 0.05], WOOD_LIGHT, 3, 4);
    b.box([1.5, 0.08, 0.3], WOOD, { at: [0, -0.12, -1.25] }, 0);
    b.box([1.62, 0.08, 0.3], WOOD, { at: [0.05, -0.16, 0.45], rot: [0, 0.16, 0.05] }, 0);
    // Mastro partido, com o que sobrou da vela.
    b.add(new CylinderGeometry(0.07, 0.1, 2.1, 6), WOOD_DARK, { at: [0, 0.55, 0.85], rot: [0, 0, 0.05] });
    b.add(new CylinderGeometry(0, 0.08, 0.3, 5), WOOD_LIGHT, { at: [-0.05, 1.7, 0.85] });
    tube(b, [[-0.04, 1.3, 0.1], [-0.04, 1.32, 0.85], [-0.04, 1.2, 1.7]], [0.045, 0.045], WOOD_DARK, 3, 4);
    around(5, (_, i) => b.box([0.05, [0.95, 0.72, 0.86, 0.5, 0.64][i]!, 0.29], i % 2 ? CREAM : 0xf0dfba, { at: [-0.02, 1.27 - [0.95, 0.72, 0.86, 0.5, 0.64][i]! / 2, 0.3 + i * 0.29] }, 0));
  });
  // Cipó florido no costado, barril meio enterrado e estrelas-do-mar.
  tube(b, [[-1.75, 0.05, 1.05], [-1.35, 0.62, 0.84], [-0.8, 0.5, 0.98], [-0.45, 0.85, 0.6]], [0.05, 0.03], LEAF_DEEP, 6, 4);
  for (const [x, y, z, c] of [[-1.6, 0.36, 0.96, LEAF], [-1.25, 0.62, 0.92, PINK], [-0.95, 0.56, 1, LEAF_LIGHT], [-0.62, 0.66, 0.9, PINK], [-0.45, 0.88, 0.66, LEAF]] as const) dot(b, 0.13, c, [x, y, z]);
  b.group({ at: [1.55, 0.18, 1.25], rot: [0.25, 0.5, 1.25] }, () => {
    b.add(new CylinderGeometry(0.25, 0.3, 0.32, 9), WOOD, { at: [0, 0.16, 0] });
    b.add(new CylinderGeometry(0.3, 0.25, 0.32, 9), WOOD, { at: [0, -0.16, 0] });
    b.add(new CylinderGeometry(0.31, 0.31, 0.07, 9), PALETTE.iron, { at: [0, 0.02, 0] });
  });
  for (const [x, z, c] of [[-0.4, 1.7, PALETTE.roof], [0.55, 1.85, PALETTE.yellow]] as const) around(5, (a) => b.add(leaf(0.24, 0.13, 0.05, 0.02, 1), c, { at: [x, -0.02, z], rot: [0, a, 0] }), x);
}

/** Rede armada entre dois coqueiros, no eixo x. */
function hammock(b: ShapeBuilder, half: number): void {
  const at = (t: number): number => 1.25 - Math.sin(t * Math.PI) * 0.62;
  const strips = 9;
  for (let i = 0; i < strips; i++) {
    const t = 0.17 + ((i + 0.5) / strips) * 0.66;
    const [x, slope] = [(t * 2 - 1) * half, -Math.cos(t * Math.PI) * 0.62 * Math.PI / (2 * half)];
    b.box([(0.72 * 2 * half) / strips, 0.05, 0.72], [PALETTE.red, CREAM, PALETTE.yellow][i % 3]!, { at: [x, at(t), 0], rot: [0, 0, Math.atan(slope)] }, 0);
  }
  for (const s of [-1, 1]) for (const z of [-0.33, 0.33]) tube(b, [[s * half, 1.32, 0], [s * half * 0.8, at(0.12), z * 0.7], [s * half * 0.66, at(0.17), z]], [0.02, 0.02], PALETTE.rope, 2, 3);
  puff(b, 0.17, PALETTE.teal, [-half * 0.5, at(0.26) + 0.12, 0], [1.1, 0.6, 1.4], 0);
}

function beehive(b: ShapeBuilder, at: Vec3, rope: number): void {
  b.group({ at }, () => {
    b.add(new CylinderGeometry(0.02, 0.02, rope, 4, 1, true), PALETTE.rope, { at: [0, rope / 2 + 0.3, 0] });
    for (const [y, r, c] of [[0.24, 0.17, GOLD], [0.08, 0.27, 0xe9a531], [-0.09, 0.29, GOLD], [-0.25, 0.2, 0xe9a531]] as const) b.add(new SphereGeometry(r, 8, 4), c, { at: [0, y, 0], scale: [1, 0.48, 1] });
    dot(b, 0.075, HOLLOW, [0, -0.06, 0.27], { scale: [1, 1, 0.4] });
  });
}

/** Cogumelo vermelho de bolinhas. */
function mushroom(b: ShapeBuilder, [x, y, z]: Vec3, size: number): void {
  b.group({ at: [x, y, z], scale: [size, size, size] }, () => {
    b.add(new CylinderGeometry(0.07, 0.1, 0.3, 6, 1, true), CREAM, { at: [0, 0.12, 0] });
    b.add(new SphereGeometry(0.24, 8, 3, 0, TAU, 0, Math.PI / 2), PALETTE.red, { at: [0, 0.24, 0], scale: [1, 0.85, 1] });
    for (const [a, h] of [[1.2, 0.36], [2.4, 0.38], [0.3, 0.34]] as const) dot(b, 0.045, WHITE, [Math.cos(a) * 0.15, h, Math.sin(a) * 0.15]);
  });
}

/** A árvore mais velha da ilha: raízes altas, copa em nuvens e colmeias penduradas. */
function giantTree(b: ShapeBuilder): void {
  tube(b, [[0, -0.3, 0], [0.05, 0.9, 0], [-0.1, 2.4, 0], [0.05, 4.4, 0]], [1.05, 0.78, 0.66, 0.6], BARK, 6, 10);
  around(7, (a, i) => {
    const r = [1.65, 1.4, 1.6, 1.35, 1.65, 1.45, 1.55][i]!;
    const at = (k: number, y: number): Vec3 => [Math.cos(a) * r * k, y, Math.sin(a) * r * k];
    tube(b, [at(0.35, 1.25), at(0.6, 0.55), at(0.85, 0.12), at(1, -0.12)], [0.3, 0.26, 0.17, 0.06], i % 2 ? BARK : 0x9b6b4a, 4, 5);
  }, 0.55);
  for (const [x, z] of [[-1.9, 0.5], [1.95, 0.35], [0.4, -1.5]] as const) tube(b, [[0, 3, 0], [x * 0.5, 3.8, z * 0.5], [x, 4.7, z]], [0.34, 0.24, 0.14], BARK, 3, 6);
  // Oco com uma corujinha.
  b.add(new SphereGeometry(0.42, 9, 6), HOLLOW, { at: [-0.05, 2.15, 0.5], scale: [0.9, 1.2, 0.5] });
  puff(b, 0.27, 0xd2a273, [-0.05, 2.02, 0.7], [0.95, 1.2, 0.6], 1);
  for (const x of [-0.17, 0.07]) {
    b.add(new SphereGeometry(0.115, 7, 5), WHITE, { at: [x, 2.16, 0.82], scale: [1, 1, 0.5] });
    dot(b, 0.06, HOLLOW, [x, 2.16, 0.88]);
    b.cone(0.07, 0.16, 0xd2a273, { at: [x * 1.25 + 0.012, 2.36, 0.72] }, 4);
  }
  b.cone(0.045, 0.1, PALETTE.yellow, { at: [-0.05, 2.07, 0.9], rot: [2.2, 0, 0] }, 4);
  for (const [x, y, z, r, color, detail] of [
    [0, 5.9, -0.1, 1.95, LEAF, 2], [-1.75, 4.95, 0.35, 1.35, LEAF_DEEP, 2], [1.8, 5, 0.25, 1.4, LEAF_DEEP, 2],
    [0.15, 4.85, 1.15, 1.1, LEAF, 2], [0.2, 5, -1.55, 1.3, LEAF_DEEP, 1], [-0.95, 6.55, 0.5, 1, LEAF_LIGHT, 1], [1.05, 6.5, 0.65, 0.95, LEAF_LIGHT, 1], [0.05, 7.4, 0, 0.95, LEAF_LIGHT, 1],
  ] as const) puff(b, r, color, [x, y, z], [1, 0.8, 1], detail);
  // Flores na copa e cipós.
  for (const [x, y, z] of [[-1.6, 5.75, 1.25], [-0.3, 5.45, 2.05], [0.75, 5.25, 2.1], [1.95, 5.75, 1.3], [-2.5, 5.2, 1.05], [2.6, 5.2, 1.2], [-0.75, 7.2, 0.95], [0.7, 7.25, 1.05], [0, 6.5, 1.75], [1.4, 6.1, 1.5], [-1.2, 4.85, 1.55], [0.1, 8.05, 0.5]] as const) puff(b, 0.17, 0xffb3c7, [x, y, z], [1, 0.8, 1], 0);
  for (const [x, z, h] of [[-0.95, 1.15, 1.2], [0.9, 1.35, 1.5], [-2.35, 0.6, 0.9]] as const) {
    b.add(new CylinderGeometry(0.03, 0.02, h, 4, 1, true), LEAF_DEEP, { at: [x, 4.3 - h / 2, z] });
    dot(b, 0.1, LEAF_LIGHT, [x, 4.3 - h, z]);
    dot(b, 0.09, LEAF, [x, 4.3 - h * 0.5, z]);
  }
  beehive(b, [2.05, 3.1, 0.65], 0.9);
  beehive(b, [-1.75, 3.35, 0.95], 0.7);
  mushroom(b, [0.72, -0.05, 1.25], 1);
  mushroom(b, [1.08, -0.08, 1.05], 0.7);
  mushroom(b, [-1.15, -0.05, 0.95], 0.85);
}

function lilyPad(b: ShapeBuilder, [x, y, z]: Vec3, radius: number, turn: number, flower?: number): void {
  b.add(new CylinderGeometry(radius, radius * 0.94, 0.05, 11, 1, true, 0, TAU * 0.9), LEAF, { at: [x, y, z], rot: [0, turn, 0] });
  b.add(new CircleGeometry(radius, 11, 0, TAU * 0.9), LEAF, { at: [x, y + 0.025, z], rot: [-Math.PI / 2, 0, turn - Math.PI / 2] });
  b.add(new CircleGeometry(radius * 0.78, 11, 0, TAU * 0.9), LEAF_LIGHT, { at: [x, y + 0.035, z], rot: [-Math.PI / 2, 0, turn - Math.PI / 2] });
  if (flower === undefined) return;
  around(7, (a) => b.add(leaf(0.24, 0.16, 0.12, -0.2, 1), flower, { at: [x, y + 0.03, z], rot: [0, a, 0] }));
  around(5, (a) => b.add(leaf(0.16, 0.12, 0.12, -0.2, 1), WHITE, { at: [x, y + 0.06, z], rot: [0, a, 0] }), 0.4);
  dot(b, 0.06, PALETTE.yellow, [x, y + 0.13, z]);
}

/** Laguinho de beira de pedra, com vitórias-régias, taboas e um sapo. */
function pond(b: ShapeBuilder, ground: (x: number, z: number) => number): void {
  const { radiusU: rx, radiusV: rz } = POND;
  const wave = (a: number): number => 1 + 0.07 * Math.sin(a * 3 + 0.6) + 0.04 * Math.sin(a * 5);
  const water = (k: number, color: number, y: number): void => {
    const g = new CircleGeometry(1, 28);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [x, z] = [p.getX(i), -p.getY(i)];
      const w = wave(Math.atan2(z, x)) * k;
      p.setXYZ(i, x * rx * w, y, z * rz * w);
    }
    // Deitado: as faces do círculo apontam para cima.
    for (let i = 0; i < p.count; i++) g.getAttribute('normal').setXYZ(i, 0, 1, 0);
    b.add(g, color);
  };
  water(1.02, PALETTE.water.shallow, 0);
  water(0.84, 0x4fbcc2, 0.012);
  water(0.6, 0x3aa0b4, 0.024);
  // Reflexos.
  for (const [x, z, w] of [[-0.9, 0.55, 0.5], [0.55, -0.5, 0.42], [0.1, 0.95, 0.34]] as const) b.box([w, 0.012, 0.05], PALETTE.water.foam, { at: [x, 0.035, z] }, 0);
  const stones = 19;
  around(stones, (a, i) => {
    const w = wave(a) * 1.07;
    const [x, z] = [Math.cos(a) * rx * w, Math.sin(a) * rz * w];
    // As pedras descem até o chão: o terreno cai para o lado do mar.
    const low = Math.min(-0.12, ground(x * 1.1, z * 1.1) - 0.08);
    const r = 0.27 + (i % 3) * 0.05;
    puff(b, 1, [STONE, STONE_DARK, 0xbdbab2][i % 3]!, [x, (low + 0.14) / 2, z], [r * 1.15, (0.14 - low) / 2 + 0.06, r], i % 3 ? 0 : 1);
  }, 0.1);
  lilyPad(b, [-0.75, 0.05, -0.2], 0.46, 0.5, PINK);
  lilyPad(b, [0.42, 0.05, 0.42], 0.52, 2.4);
  lilyPad(b, [0.95, 0.05, -0.32], 0.36, 4, 0xffd9e3);
  lilyPad(b, [-0.2, 0.05, 0.85], 0.3, 1.2);
  lilyPad(b, [-0.02, 0.05, -0.75], 0.34, 5);
  // Sapo na folha.
  b.group({ at: [0.42, 0.16, 0.42], rot: [0, 0.5, 0] }, () => {
    puff(b, 0.17, 0x7cc142, [0, 0.03, 0], [1, 0.8, 1.15], 1);
    for (const s of [-1, 1]) {
      dot(b, 0.062, 0x9ad95a, [s * 0.09, 0.17, 0.09]);
      dot(b, 0.034, HOLLOW, [s * 0.095, 0.185, 0.14]);
      dot(b, 0.07, 0x6aae38, [s * 0.17, -0.06, 0.02], { scale: [0.8, 0.8, 1.4] });
    }
  });
  // Taboas atrás e flores na beira.
  for (const [x, z, h] of [[-1.35, -1.25, 1.15], [-1.1, -1.42, 1.4], [-0.82, -1.5, 1.05], [1.3, -1.28, 1.2], [1.52, -1.08, 0.95]] as const) {
    b.add(new CylinderGeometry(0.02, 0.025, h, 4, 1, true), LEAF_DEEP, { at: [x, h / 2 - 0.1, z] });
    b.add(new CylinderGeometry(0.06, 0.06, 0.3, 6), WOOD_DARK, { at: [x, h - 0.05, z] });
    b.add(leaf(h * 0.75, 0.1, h * 0.35, -h * 0.4, 1), LEAF, { at: [x, 0, z], rot: [0, x * 3, 0] });
  }
  for (const [x, z, c] of [[-1.95, 0.95, PINK], [-1.7, 1.25, PALETTE.yellow], [1.75, 1.15, WHITE], [2.05, 0.75, PINK], [0.6, 1.95, PALETTE.yellow], [0.25, 1.98, WHITE]] as const) {
    const y = ground(x, z);
    b.add(new CylinderGeometry(0.02, 0.02, 0.3, 3, 1, true), LEAF_DEEP, { at: [x, y + 0.14, z] });
    dot(b, 0.12, c, [x, y + 0.3, z], { scale: [1, 0.6, 1] });
    dot(b, 0.05, c === PALETTE.yellow ? WHITE : PALETTE.yellow, [x, y + 0.37, z]);
  }
}

/** Estrado de madeira na encosta, com a luneta de latão virada para o mar. */
function lookout(b: ShapeBuilder, ground: (x: number, z: number) => number, deck: number): void {
  const half = 1.12;
  const planks = 8;
  const y = deck;
  for (let i = 0; i < planks; i++) b.box([(half * 2) / planks - 0.025, 0.1, half * 2], [WOOD_LIGHT, WOOD, 0xcb8f57][i % 3]!, { at: [((i + 0.5) / planks) * half * 2 - half, y, 0] }, 0.02);
  for (const z of [-half + 0.12, half - 0.12]) b.box([half * 2 + 0.06, 0.14, 0.14], WOOD_DARK, { at: [0, y - 0.12, z] }, 0);
  // Pés até o chão e corrimão nos lados do mar.
  const posts = [[-half, half], [0, half], [half, half], [half, 0], [half, -half]] as const;
  for (const [x, z] of [...posts, [-half, -half]] as const) {
    const low = ground(x * 0.94, z * 0.94) - 0.15;
    const top = x === -half && z === -half ? y : y + 0.78;
    b.box([0.14, top - low, 0.14], WOOD_DARK, { at: [x * 0.94, (top + low) / 2, z * 0.94] }, 0);
    if (top > y) dot(b, 0.1, WOOD_LIGHT, [x * 0.94, top + 0.04, z * 0.94]);
  }
  for (let i = 1; i < posts.length; i++) {
    const [[ax, az], [bx, bz]] = [posts[i - 1]!, posts[i]!];
    for (const [h, sag] of [[0.66, 0.1], [0.36, 0.08]] as const) {
      tube(b, [[ax * 0.94, y + h, az * 0.94], [(ax + bx) * 0.47, y + h - sag, (az + bz) * 0.47], [bx * 0.94, y + h, bz * 0.94]], [0.035, 0.035], PALETTE.rope, 4, 4);
    }
  }
  // Tripé e luneta.
  b.group({ at: [0.05, y + 0.05, 0.05], rot: [0, -0.5, 0], scale: [1.28, 1.28, 1.28] }, () => {
    around(3, (a) => tube(b, [[0, 0.98, 0], [Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42]], [0.04, 0.05], WOOD_DARK, 1, 5), 0.5);
    b.add(new CylinderGeometry(0.09, 0.12, 0.2, 8), BRASS_DARK, { at: [0, 1.02, 0] });
    b.group({ at: [0, 1.2, 0], rot: [0, 0, 0.16] }, () => {
      const part = (top: number, bottom: number, length: number, x: number, color: number): ShapeBuilder => b.add(new CylinderGeometry(top, bottom, length, 10), color, { at: [x, 0, 0], rot: [0, 0, -Math.PI / 2] });
      part(0.2, 0.17, 0.75, 0.45, BRASS);
      part(0.24, 0.24, 0.12, 0.84, GOLD);
      part(0.19, 0.19, 0.03, 0.9, PALETTE.glass);
      part(0.15, 0.14, 0.5, -0.12, 0xf0bc55);
      part(0.18, 0.18, 0.07, 0.1, BRASS_DARK);
      part(0.11, 0.1, 0.4, -0.5, BRASS);
      part(0.14, 0.14, 0.08, -0.7, GOLD);
    });
  });
  pennant(b, [half * 0.94, y, -half * 0.94], 2.5, PALETTE.red);
  // Lajes e degrau do lado da trilha.
  for (const [x, z, size] of [[-2.82, 0.05, 0.3], [-2.25, -0.16, 0.34], [-1.62, 0.1, 0.27]] as const) puff(b, size, 0xbdbab2, [x, ground(x, z) + 0.02, z], [1.15, 0.22, 0.9], 1);
  b.box([0.34, 0.12, 0.9], WOOD, { at: [-half - 0.18, Math.min(y - 0.1, ground(-half - 0.18, 0) + 0.08), 0] }, 0.03);
}

const HEROES: Record<AreaId, Draw> = {
  enseada(b) {
    onGround(b, ...SCENERY.enseada.hero, 0, () => wreck(b));
    onGround(b, HAMMOCK.u, HAMMOCK.v, HAMMOCK.rotation, () => hammock(b, HAMMOCK.half - 0.06));
  },
  bosque(b) {
    onGround(b, ...SCENERY.bosque.hero, 0, () => giantTree(b));
    const level = terrainHeight(POND.u - 1.7, POND.v) + 0.06;
    b.group({ at: [POND.u, level, POND.v] }, () => pond(b, (x, z) => terrainHeight(POND.u + x, POND.v + z) - level));
  },
  mirante(b) {
    const [u, v] = SCENERY.mirante.hero;
    const base = terrainHeight(u, v);
    // O estrado sai na altura do topo do morro.
    b.group({ at: [u, base, v] }, () => lookout(b, (x, z) => terrainHeight(u + x, v + z) - base, terrainHeight(u - 1.1, v - 1.1) - base + 0.1));
  },
};

/** A atração da área, já no lugar; o resto do cenário são árvores e pedras. */
export function heroModel(id: AreaId): BufferGeometry {
  const b = new ShapeBuilder();
  HEROES[id](b);
  return b.build(id).geometry;
}

/** Placa de entrada: tábua grossa entre dois postes, seta entalhada e um cipó florido por cima. `turn` gira a seta (0 aponta para a direita). */
export function areaSignModel(turn: number): BufferGeometry {
  const b = new ShapeBuilder();
  for (const x of [-0.78, 0.78]) {
    b.add(new CylinderGeometry(0.085, 0.11, 1.95, 7), WOOD_DARK, { at: [x, 0.85, -0.02], rot: [0, 0, x * 0.03] });
    puff(b, 0.2, LEAF_DEEP, [x * 1.08, 0.06, 0.12], [1.2, 0.8, 1], 0);
    puff(b, 0.15, LEAF_LIGHT, [x * 0.86, 0.05, 0.2], [1.2, 0.8, 1], 0);
  }
  b.box([1.95, 0.92, 0.12], WOOD_DARK, { at: [0, 1.2, 0.05], rot: [0, 0, 0.025] });
  for (const [i, w] of [1.78, 1.84, 1.78].entries()) b.box([w, 0.265, 0.12], i === 1 ? 0xe3ad72 : WOOD_LIGHT, { at: [0, 0.925 + i * 0.275, 0.11], rot: [0, 0, 0.025] }, 0.04);
  // Seta entalhada: fundo escuro, com a beira de baixo clara para parecer funda.
  b.group({ at: [0, 1.2, 0.176], rot: [0, 0, turn] }, () => {
    const cut = (color: number, x: number, y: number, z: number): void => {
      b.box([0.62, 0.15, 0.01], color, { at: [-0.16 + x, y, z] }, 0);
      b.add(new CircleGeometry(0.31, 3), color, { at: [0.24 + x, y, z + 0.005] });
    };
    const [dx, dy] = [Math.sin(turn) * -0.03, Math.cos(turn) * -0.03];
    cut(0xf6cf98, dx, dy, 0);
    cut(0x6b3f28, 0, 0, 0.008);
  });
  // Cipó.
  const vine: Vec3[] = [[-0.95, 0.35, 0.12], [-0.72, 0.95, 0.16], [-0.92, 1.5, 0.1], [-0.45, 1.8, 0.14], [0.1, 1.68, 0.18], [0.55, 1.86, 0.1], [0.96, 1.6, 0.12], [0.84, 1.2, 0.2]];
  tube(b, vine, [0.045, 0.04, 0.025], LEAF_DEEP, 16, 4);
  vine.forEach(([x, y, z], i) => {
    b.add(leaf(0.3, 0.2, 0.05, 0.08, 1), i % 2 ? LEAF_LIGHT : LEAF, { at: [x, y, z + 0.03], rot: [0.9, i * 1.4, 0.3] });
    b.add(leaf(0.26, 0.18, 0.05, 0.08, 1), LEAF, { at: [x, y, z + 0.03], rot: [0.9, i * 1.4 + 2.6, 0.3] });
  });
  for (const [x, y, z, r] of [[-0.88, 1.52, 0.2, 0.12], [-0.42, 1.84, 0.22, 0.14], [-0.2, 1.74, 0.24, 0.09], [0.62, 1.86, 0.2, 0.13], [0.95, 1.52, 0.2, 0.1]] as const) {
    around(5, (a) => dot(b, r * 0.6, PINK, [x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, z], { scale: [1, 1, 0.6] }, 5, 3), 0.3);
    dot(b, r * 0.45, PALETTE.yellow, [x, y, z + r * 0.35]);
  }
  return b.build('area-sign').geometry;
}
