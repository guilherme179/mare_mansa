import { PALETTE } from '../config/palette';
import type { BuildingId } from '../data/buildings';
import { ShapeBuilder } from '../render/ShapeBuilder';
import {
  GOLD, awning, ball, bunting, coneRoof, dormer, fish, flowerBox, gableRoof, lantern, parasol, pennant,
  roundTower, shutterWindow, smallRoof, upperFloor, walls,
} from './buildingParts';
import { EXTRA_EAVES, EXTRA_MODELS } from './buildingModelsExtra';

const CLAY = 0xd9825a;
const CLAY_DARK = 0xa9583a;

const SALMON = 0xf58563;
const SKY = 0x9fcfe6;
const EMBER = 0xff9a3c;

/** Altura do beiral em cada nível, para o telhado e o andaime acompanharem. */
const EAVES: Record<BuildingId, [number, number, number, number]> = {
  market: [2.1, 2.1, 2.1, 2.1],
  warehouse: [2.1, 2.1, 2.1, 3.1],
  fishmonger: [2, 2, 3.15, 3.15],
  smokehouse: [1.95, 1.95, 3, 3],
  kitchen: [1.95, 1.95, 3.05, 3.05],
  cottage: [1.75, 1.75, 2.85, 2.85],
  oysters: [1.2, 1.2, 2.3, 2.3],
  inn: [2.9, 2.9, 2.9, 3.8],
  ...EXTRA_EAVES,
};

/**
 * O nível 1 é a casa simples; cada nível soma peças às do anterior.
 * O lote é apertado, com caminhos e vizinhos em volta: a vila prospera mais para cima que para os lados.
 * Abaixo da cabeça de quem passa (y = 1,9), o que se soma na frente fica até z = 1,5.
 */
const MODELS: Record<BuildingId, (b: ShapeBuilder, level: number) => void> = {
  ...EXTRA_MODELS,
  market: (b, level) => {
    b.box([3.2, 0.2, 2.4], PALETTE.woodLight, { at: [0, 0.1, 0] });
    for (const x of [-1.4, 0, 1.4]) for (const z of [-1, 1]) b.cylinder(0.09, 0.11, 2, PALETTE.woodDark, { at: [x, 1.1, z] });
    gableRoof(b, 3.2, 2.3, 2.1, 0.95, [PALETTE.blue, PALETTE.teal]);
    for (const x of [-0.75, 0.75]) {
      b.box([1.2, 0.7, 0.7], PALETTE.wood, { at: [x, 0.55, 0.7] });
      b.box([1.3, 0.1, 0.85], PALETTE.woodLight, { at: [x, 0.95, 0.7] });
      for (let i = 0; i < 3; i++) fish(b, [x - 0.3 + i * 0.32, 1.1, 0.75], i % 2 ? PALETTE.pink : PALETTE.fish, 0.7);
    }
    fish(b, [0.1, 2.55, 1.35], PALETTE.yellow, 1.4);
    if (level < 2) return;
    awning(b, [0, 2.02, 1.6], 3.3, 0.6, [PALETTE.red, PALETTE.white]);
    for (const x of [-1.72, 1.72]) {
      pennant(b, [x, 3, 0], 1, x < 0 ? PALETTE.red : PALETTE.yellow);
      b.box([0.44, 0.42, 0.44], PALETTE.woodLight, { at: [x * 0.97, 0.42, 0.85] });
      for (let i = 0; i < 4; i++) ball(b, 0.13, x < 0 ? PALETTE.red : PALETTE.yellow, { at: [x * 0.97 - 0.11 + (i % 2) * 0.22, 0.68, 0.74 + (i >> 1) * 0.22] });
    }
    if (level < 4) bunting(b, [-1.72, 3.85, 0], [1.72, 3.85, 0], 0.4);
    if (level < 3) return;
    // Uma banca nova de cada lado, com toldo próprio.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        b.box([0.72, 0.07, 0.31], i % 2 ? PALETTE.white : PALETTE.yellow, { at: [side * 1.9, 1.72, -0.93 + i * 0.31], rot: [0, 0, side * -0.4] }, 0);
      }
      for (const z of [-0.95, 0.85]) b.cylinder(0.05, 0.06, 1.55, PALETTE.woodDark, { at: [side * 2.12, 0.78, z] }, 6);
      b.box([0.55, 0.65, 1.5], PALETTE.wood, { at: [side * 1.88, 0.33, -0.1] });
      for (let i = 0; i < 8; i++) {
        ball(b, 0.119, [PALETTE.leafLight, SALMON, PALETTE.yellow, PALETTE.red][i >> 1]!, { at: [side * (1.78 + (i % 2) * 0.24), 0.72, -0.67 + (i >> 1) * 0.38] });
      }
    }
    for (const x of [-1.05, -0.35, 0.35, 1.05]) lantern(b, [x, 1.72, 1.38]);
    if (level < 4) return;
    // Lanternim envidraçado com o peixe de ouro no alto.
    b.box([1.7, 1.1, 1.15], PALETTE.cream, { at: [0, 3.1, 0] });
    for (let i = 0; i < 4; i++) b.box([0.32, 0.42, 0.06], PALETTE.glass, { at: [-0.6 + i * 0.4, 3.36, 0.58] }, 0);
    for (const x of [-0.86, 0.86]) b.box([0.06, 0.42, 0.7], PALETTE.glass, { at: [x, 3.36, 0] }, 0);
    gableRoof(b, 1.7, 1.15, 3.65, 0.6, [PALETTE.roof, PALETTE.red], 2);
    b.cylinder(0.04, 0.04, 0.5, PALETTE.woodDark, { at: [0, 4.5, 0] }, 6);
    fish(b, [0.08, 4.85, 0], GOLD, 1.7);
    for (const side of [-1, 1]) bunting(b, [side * 1.72, 3.85, 0], [side * 0.95, 3.75, 0.55], 0.15);
  },
  warehouse: (b, level) => {
    const eave = EAVES.warehouse[level - 1]!;
    walls(b, 3.2, 1.9, 2.3, [PALETTE.roofDark, PALETTE.red], PALETTE.cream);
    gableRoof(b, 3.2, 2.3, eave, 1.05, [PALETTE.woodDark, PALETTE.wood]);
    b.box([1.4, 1.45, 0.1], PALETTE.wood, { at: [0, 0.95, 1.17] });
    for (const rot of [0.77, -0.77]) b.box([0.1, 1.9, 0.05], PALETTE.cream, { at: [0, 0.95, 1.24], rot: [0, 0, rot] }, 0.01);
    for (const x of [-1.25, 1.3]) b.box([0.55, 0.55, 0.55], PALETTE.woodLight, { at: [x, 0.3, 1.55], rot: [0, x, 0] });
    b.cylinder(0.3, 0.3, 0.7, PALETTE.wood, { at: [1.85, 0.35, 0.6] }, 14);
    if (level < 2) return;
    // Sótão com guincho, e carga chegando.
    dormer(b, [0, eave, 0.72], [1.25, 0.95, 1.25], PALETTE.red, [PALETTE.woodDark, PALETTE.wood]);
    b.box([0.72, 0.72, 0.08], PALETTE.cream, { at: [0, eave + 0.42, 1.36] }, 0);
    b.box([0.58, 0.6, 0.08], PALETTE.woodDark, { at: [0, eave + 0.4, 1.39] }, 0);
    b.box([0.12, 0.12, 1.1], PALETTE.woodDark, { at: [0, eave + 1.12, 1.4] });
    b.cylinder(0.1, 0.1, 0.08, PALETTE.iron, { at: [0, eave + 1, 1.8], rot: [0, 0, Math.PI / 2] }, 8);
    b.cylinder(0.025, 0.025, 0.75, PALETTE.rope, { at: [0, eave + 0.62, 1.8] }, 5);
    b.box([0.42, 0.38, 0.42], GOLD, { at: [0, eave + 0.1, 1.75], rot: [0, 0.4, 0] });
    for (const [y, z, tone] of [[0.27, 0.85, 0], [0.27, 0.28, 1], [0.27, -0.3, 0], [0.8, 0.58, 1], [0.8, 0, 0], [1.33, 0.3, 1]] as const) {
      b.box([0.5, 0.5, 0.5], tone ? PALETTE.woodLight : PALETTE.teal, { at: [-1.94, y, z], rot: [0, z * 0.2, 0] });
      b.box([0.53, 0.07, 0.53], PALETTE.woodDark, { at: [-1.94, y + 0.1, z], rot: [0, z * 0.2, 0] }, 0);
    }
    if (level < 3) return;
    // Silo de sal, ao lado.
    const silo = eave + 0.75;
    roundTower(b, [1.8, 0, -0.4], 0.6, silo, [PALETTE.white, PALETTE.cream], 6);
    for (const y of [0.9, silo - 0.5]) b.cylinder(0.63, 0.63, 0.1, PALETTE.teal, { at: [1.8, y, -0.4] }, 14);
    coneRoof(b, [1.8, silo, -0.4], 0.72, 0.85, [PALETTE.teal, 0x277f7a]);
    for (const x of [-0.95, 0.95]) shutterWindow(b, [x * 1.12, 1.35, 1.16], 0.36, 0.45, PALETTE.cream, PALETTE.teal);
    if (level < 4) return;
    upperFloor(b, 3.2, 1, 2.3, 2.1, [PALETTE.red, PALETTE.roofDark], PALETTE.cream);
    for (const x of [-1.08, 1.08]) shutterWindow(b, [x, 2.65, 1.17], 0.42, 0.5, PALETTE.cream, PALETTE.teal);
    awning(b, [0, 2, 1.45], 1.7, 0.6, [PALETTE.teal, PALETTE.white]);
    for (const x of [-0.95, 0.95]) lantern(b, [x, 1.7, 1.32]);
    // Respiro na cumeeira, com cata-vento de peixe.
    b.box([0.6, 0.55, 0.6], PALETTE.cream, { at: [-0.95, eave + 1.2, 0] });
    coneRoof(b, [-0.95, eave + 1.45, 0], 0.52, 0.5, [PALETTE.teal, 0x277f7a]);
    fish(b, [-0.9, eave + 2.2, 0], GOLD, 1.1);
  },
  fishmonger: (b, level) => {
    walls(b, 2.8, 1.8, 2.1, [PALETTE.white, PALETTE.cream], PALETTE.teal);
    const eave = EAVES.fishmonger[level - 1]!;
    gableRoof(b, 2.8, 2.1, eave, 0.9, [PALETTE.teal, PALETTE.blue]);
    b.box([0.75, 1.3, 0.1], PALETTE.blue, { at: [-0.75, 0.85, 1.07] });
    b.box([1.2, 0.7, 0.08], PALETTE.glass, { at: [0.55, 1.2, 1.07] });
    b.box([1.4, 0.12, 0.45], PALETTE.woodLight, { at: [0.55, 0.78, 1.25] });
    if (level < 2) for (let i = 0; i < 5; i++) b.box([0.3, 0.08, 0.6], i % 2 ? PALETTE.white : PALETTE.red, { at: [-0.05 + i * 0.3, 1.72, 1.35], rot: [0.35, 0, 0] });
    for (let i = 0; i < 3; i++) fish(b, [0.15 + i * 0.4, 0.92, 1.3], PALETTE.pink, 0.6);
    b.cylinder(0.45, 0.45, 0.1, PALETTE.woodDark, { at: [1.47, 1.7, 0], rot: [0, 0, Math.PI / 2] }, 18);
    b.sphere(0.24, PALETTE.fish, { at: [1.55, 1.7, 0], scale: [0.3, 0.65, 1.2] });
    if (level < 2) return;
    awning(b, [0, 1.99, 1.4], 3.1, 0.75, [PALETTE.red, PALETTE.white]);
    // Banca de gelo cheia e a placa do peixe grande.
    b.box([1.5, 0.5, 0.5], PALETTE.blue, { at: [0.55, 0.42, 1.24] });
    for (const x of [-1.62, 1.62]) {
      b.box([0.5, 0.4, 0.7], x < 0 ? PALETTE.teal : PALETTE.blue, { at: [x, 0.22, 0.72] });
      b.box([0.42, 0.06, 0.66], PALETTE.white, { at: [x, 0.43, 0.72] }, 0);
      for (const dz of [-0.17, 0.17]) fish(b, [x + 0.06, 0.5, 0.72 + dz], x < 0 ? SALMON : PALETTE.fish, 0.65);
    }
    if (level < 4) {
      b.box([1.7, 0.8, 0.12], PALETTE.white, { at: [0, eave + 0.62, 1.12], rot: [-0.12, 0, 0] });
      b.box([1.82, 0.1, 0.16], PALETTE.red, { at: [0, eave + 0.2, 1.18] });
      fish(b, [0.12, eave + 0.64, 1.24], SALMON, 2);
    }
    if (level < 3) return;
    upperFloor(b, 2.8, 1.15, 2.1, 2, [SKY, 0xb9deee], PALETTE.white);
    for (const x of [-0.92, 0, 0.92]) {
      shutterWindow(b, [x, 2.62, 1.06], 0.38, 0.5, PALETTE.white, PALETTE.teal);
      flowerBox(b, [x, 2.27, 1.16], 0.6);
    }
    for (const x of [-1.35, -0.2, 1.35]) lantern(b, [x, 1.62, 1.4]);
    if (level < 4) return;
    // O salmão gigante que se vê do mar.
    const ridge = eave + 0.9;
    for (const x of [-0.45, 0.45]) b.cylinder(0.07, 0.09, 0.4, PALETTE.white, { at: [x, ridge + 0.15, 0] }, 6);
    b.group({ at: [0.1, ridge + 0.72, 0], rot: [0, 0, 0.14] }, () => {
      b.sphere(0.5, SALMON, { scale: [1.75, 0.82, 0.6] });
      b.sphere(0.46, PALETTE.cream, { at: [0.05, -0.1, 0], scale: [1.6, 0.72, 0.62] });
      for (const s of [-1, 1]) b.cone(0.34, 0.62, SALMON, { at: [-1.02, s * 0.22, 0], rot: [0, 0, -Math.PI / 2 - s * 0.6], scale: [1, 1, 0.35] }, 4);
      b.cone(0.3, 0.42, 0xd9634a, { at: [0, 0.5, 0], rot: [0, 0, 0.5], scale: [1, 1, 0.3] }, 4);
      b.cone(0.18, 0.36, 0xd9634a, { at: [0.15, -0.1, 0.34], rot: [0.5, 0, 2.2], scale: [1, 1, 0.3] }, 4);
      ball(b, 0.11, PALETTE.white, { at: [0.52, 0.12, 0.23] });
      ball(b, 0.06, 0x2d2019, { at: [0.55, 0.12, 0.32] });
      // Coroa de campeã da rua.
      b.cylinder(0.2, 0.17, 0.14, GOLD, { at: [0.42, 0.44, 0], rot: [0, 0, -0.25] }, 8);
      for (const dx of [-0.13, 0, 0.13]) b.cone(0.06, 0.16, GOLD, { at: [0.44 + dx, 0.57 - dx * 0.25, 0.02], rot: [0, 0, -0.25] }, 4);
    });
    for (const x of [-1.5, 1.5]) pennant(b, [x, ridge, 0], 0.75, x < 0 ? PALETTE.yellow : PALETTE.red);
    bunting(b, [-1.45, eave + 0.05, 1.42], [1.45, eave + 0.05, 1.42], 0.12);
  },
  cottage: (b, level) => {
    walls(b, 2.3, 1.55, 1.9, [PALETTE.cream, PALETTE.plaster], PALETTE.wood);
    const eave = EAVES.cottage[level - 1]!;
    gableRoof(b, 2.3, 1.9, eave, 0.85, [PALETTE.pine, PALETTE.teal]);
    b.box([0.6, 1.1, 0.1], PALETTE.woodDark, { at: [-0.5, 0.75, 0.97] });
    b.box([0.65, 0.55, 0.08], PALETTE.glass, { at: [0.55, 1.05, 0.97] });
    b.box([0.3, 0.7, 0.3], PALETTE.stone, { at: [0.7, eave + 0.8, -0.3] });
    for (const x of [1.45, 1.95]) b.cylinder(0.05, 0.06, 1.1, PALETTE.woodDark, { at: [x, 0.55, 0.6] });
    b.box([0.55, 0.04, 0.04], PALETTE.wood, { at: [1.7, 1.05, 0.6] });
    for (const [x, color] of [[1.57, PALETTE.blue], [1.83, PALETTE.red]] as const) b.box([0.2, 0.32, 0.04], color, { at: [x, 0.86, 0.6] });
    if (level < 2) return;
    // Varanda na frente e canteiros floridos.
    for (let i = 0; i < 6; i++) b.box([0.42, 0.16, 0.52], i % 2 ? PALETTE.woodLight : PALETTE.wood, { at: [-1.05 + i * 0.42, 0.12, 1.2] }, 0);
    for (const x of [-1.2, -0.12, 1.2]) b.box([0.1, 1.45, 0.1], PALETTE.white, { at: [x, 0.85, 1.38] }, 0);
    for (let i = 0; i < 7; i++) b.box([0.39, 0.08, 0.72], i % 2 ? PALETTE.cream : PALETTE.pine, { at: [-1.17 + i * 0.39, 1.68, 1.2], rot: [0.24, 0, 0] }, 0);
    b.box([1.3, 0.07, 0.07], PALETTE.white, { at: [0.54, 0.72, 1.4] }, 0);
    for (let i = 0; i < 6; i++) b.box([0.06, 0.45, 0.05], PALETTE.white, { at: [0.05 + i * 0.2, 0.45, 1.4] }, 0);
    flowerBox(b, [0.55, 0.68, 1.06], 0.8);
    for (let i = 0; i < 7; i++) {
      const z = -0.75 + i * 0.28;
      if (i % 2) ball(b, 0.3, PALETTE.leaf, { at: [-1.48, 0.12, z], scale: [0.7, 0.75, 1.15] });
      ball(b, 0.11, [PALETTE.pink, PALETTE.yellow, PALETTE.red][i % 3]!, { at: [-1.52, 0.33, z + 0.04] });
    }
    if (level < 3) return;
    upperFloor(b, 2.3, 1.1, 1.9, 1.75, [SKY, 0xb9deee], PALETTE.white);
    for (const x of [-0.58, 0.58]) {
      shutterWindow(b, [x, 2.42, 0.96], 0.44, 0.5, PALETTE.white, PALETTE.yellow);
      flowerBox(b, [x, 2.06, 1.06], 0.72);
    }
    if (level < 4) return;
    // Lucarna, primavera subindo pela parede e cata-vento de ouro.
    dormer(b, [0, eave + 0.02, 0.5], [0.95, 0.62, 1.05], 0xb9deee, [PALETTE.pine, PALETTE.teal]);
    b.cylinder(0.24, 0.24, 0.06, PALETTE.white, { at: [0, eave + 0.42, 1.03], rot: [Math.PI / 2, 0, 0] }, 12);
    b.cylinder(0.17, 0.17, 0.06, PALETTE.glass, { at: [0, eave + 0.42, 1.06], rot: [Math.PI / 2, 0, 0] }, 12);
    for (const [x, y, z, r] of [
      [-1.27, 0.5, 1.1, 0.24], [-1.32, 0.95, 1.05, 0.27], [-1.3, 1.4, 1.12, 0.3], [-1.2, 1.8, 1.12, 0.34], [-0.8, 1.88, 1.2, 0.28],
      [-1.28, 2.2, 0.98, 0.29], [-1.24, 2.6, 0.96, 0.24], [1.22, 1.78, 1.2, 0.26],
    ] as const) b.blob(r, y % 0.2 > 0.1 ? 0xe85f94 : PALETTE.pink, { at: [x, y, z], scale: [1, 0.9, 0.8] }, 0.12, 1);
    b.cylinder(0.03, 0.03, 0.5, PALETTE.woodDark, { at: [-0.85, eave + 1.1, 0] }, 6);
    fish(b, [-0.8, eave + 1.42, 0], GOLD, 1.05);
    lantern(b, [-0.12, 1.35, 1.44]);
  },
  oysters: (b, level) => {
    b.box([3.2, 0.3, 2.4], PALETTE.stone, { at: [0, 0.12, 0] });
    b.box([2.8, 0.1, 2], PALETTE.glass, { at: [0, 0.3, 0] });
    for (const x of [-1.45, 0, 1.45]) for (const z of [-1.05, 1.05]) b.cylinder(0.08, 0.09, 0.9, PALETTE.woodDark, { at: [x, 0.55, z] });
    for (const z of [-0.6, 0.1, 0.75]) {
      b.cylinder(0.035, 0.035, 2.9, PALETTE.wood, { at: [0, 0.75, z], rot: [0, 0, Math.PI / 2] });
      for (let i = 0; i < 6; i++) b.sphere(0.17, i % 2 ? PALETTE.stoneDark : PALETTE.plasterDark, { at: [-1.1 + i * 0.44, 0.5, z], scale: [1, 0.55, 0.8] });
    }
    b.cylinder(0.28, 0.22, 0.45, PALETTE.woodLight, { at: [1.85, 0.23, 0.7] }, 12);
    b.sphere(0.13, PALETTE.white, { at: [1.85, 0.5, 0.7] });
    if (level < 2) return;
    // Passarela na frente e um tanque alto que escorre no de baixo.
    for (let i = 0; i < 8; i++) b.box([0.36, 0.1, 0.42], i % 2 ? PALETTE.wood : PALETTE.woodLight, { at: [-1.13 + i * 0.375, 0.42, 1.24] }, 0);
    b.box([1.5, 0.6, 0.75], PALETTE.wood, { at: [0.75, 0.85, -0.72] });
    b.box([1.34, 0.06, 0.6], PALETTE.water.shallow, { at: [0.75, 1.14, -0.72] }, 0);
    b.box([0.3, 0.75, 0.05], PALETTE.white, { at: [0.75, 0.72, -0.33] }, 0);
    for (let i = 0; i < 4; i++) ball(b, 0.15, i % 2 ? PALETTE.pink : PALETTE.plasterDark, { at: [0.25 + i * 0.34, 1.2, -0.72], scale: [1, 0.6, 0.85] });
    for (const [x, z] of [[-1.45, 1.2], [1.6, 1.4]] as const) {
      b.cylinder(0.05, 0.06, 1.8, PALETTE.woodDark, { at: [x, 0.9, z] }, 6);
      lantern(b, [x, 1.9, z]);
    }
    if (level < 3) return;
    // Casinha do criador sobre estacas.
    for (const x of [-1.4, -0.2]) for (const z of [-0.95, 0.1]) b.cylinder(0.07, 0.07, 1.2, PALETTE.woodDark, { at: [x, 0.6, z] }, 6);
    b.group({ at: [-0.8, 0, -0.42] }, () => {
      upperFloor(b, 1.35, 1.15, 1.15, 1.15, [PALETTE.white, PALETTE.cream], PALETTE.teal);
      smallRoof(b, 1.35, 1.15, 2.3, 0.75, [PALETTE.pink, 0xf6b3c0]);
      for (let i = 0; i < 3; i++) b.box([1.3 * (1 - (i + 0.5) / 3), 0.25, 1.1], PALETTE.white, { at: [0, 2.3 + (i + 0.5) * 0.25, 0] }, 0);
      b.box([0.42, 0.8, 0.06], PALETTE.teal, { at: [-0.3, 1.6, 0.6] }, 0);
      b.box([0.42, 0.42, 0.06], PALETTE.glass, { at: [0.3, 1.8, 0.6] }, 0);
    });
    if (level < 4) return;
    // A concha gigante com a pérola.
    b.group({ at: [0.92, 1.15, -0.55], scale: [1.35, 1.35, 1.35] }, () => {
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.36;
        ball(b, 0.5, i % 2 ? PALETTE.pink : 0xffd3dc, { at: [Math.sin(a) * 0.38, 0.18 + Math.cos(a) * 0.42, -0.15], rot: [-0.2, 0, -a], scale: [0.48, 1, 0.26] });
      }
      b.sphere(0.5, 0xf6b3c0, { at: [0, 0.12, 0.12], scale: [1.2, 0.32, 0.8] });
      b.sphere(0.24, PALETTE.white, { at: [0, 0.4, 0.16] });
    });
    bunting(b, [-1.45, 1.78, 1.2], [1.6, 1.78, 1.4], 0.35);
    pennant(b, [-0.8, 3.05, -0.9], 0.7, PALETTE.teal);
  },
  inn: (b, level) => {
    const eave = EAVES.inn[level - 1]!;
    walls(b, 2.9, 2.7, 2.1, [PALETTE.yellow, 0xf8cd6e], PALETTE.white);
    gableRoof(b, 2.9, 2.1, eave, 1, [PALETTE.roof, PALETTE.roofDark]);
    b.box([3.1, 0.14, 0.6], PALETTE.wood, { at: [0, 1.6, 1.25] });
    for (let i = 0; i < 8; i++) b.box([0.08, 0.4, 0.08], PALETTE.white, { at: [-1.45 + i * 0.414, 1.85, 1.5] });
    b.box([3.1, 0.08, 0.1], PALETTE.white, { at: [0, 2.08, 1.5] });
    b.box([0.75, 1.25, 0.1], PALETTE.teal, { at: [0, 0.83, 1.07] });
    for (const x of [-0.95, 0.95]) for (const y of [0.95, 2.3]) b.box([0.55, 0.55, 0.08], PALETTE.glass, { at: [x, y, 1.07] });
    b.box([0.55, 0.55, 0.08], PALETTE.glass, { at: [0, 2.3, 1.07] });
    if (level < 2) return;
    // Lucarnas, toldo na porta e janelas enfeitadas.
    for (const x of level < 4 ? [-0.75, 0.75] : [-0.75]) {
      dormer(b, [x, eave + 0.05, 0.62], [0.72, 0.52, 0.9], PALETTE.white, [PALETTE.roofDark, PALETTE.roof]);
      b.box([0.4, 0.4, 0.06], PALETTE.glass, { at: [x, eave + 0.36, 1.09] }, 0);
    }
    for (const x of [-0.95, 0.95]) {
      for (const y of [0.95, 2.3]) for (const side of [-1, 1]) b.box([0.17, 0.62, 0.06], PALETTE.teal, { at: [x + side * 0.37, y, 1.09] }, 0);
      flowerBox(b, [x, 0.58, 1.18], 0.7);
    }
    awning(b, [0, 1.4, 1.28], 1.05, 0.42, [PALETTE.teal, PALETTE.white], 0.5);
    for (const x of [-1.35, -0.7, 0.7]) lantern(b, [x, 1.34, 1.38]);
    if (level < 3) return;
    // Torreão redondo na esquina.
    const top = eave + 0.75;
    roundTower(b, [1.68, 0, 0.72], 0.55, top, [0xf8cd6e, PALETTE.yellow], 6);
    for (const y of [1.6, top]) b.cylinder(0.61, 0.61, 0.12, PALETTE.white, { at: [1.68, y, 0.72] }, 14);
    for (const y of level < 4 ? [1, 2.3, 3.1] : [1, 2.3, 3.75]) {
      for (const a of [-0.75, 0.15, 1.05]) {
        b.box([0.3, 0.55, 0.08], PALETTE.white, { at: [1.68 + Math.sin(a) * 0.53, y, 0.72 + Math.cos(a) * 0.53], rot: [0, a, 0] }, 0);
        b.box([0.2, 0.45, 0.08], PALETTE.glass, { at: [1.68 + Math.sin(a) * 0.55, y, 0.72 + Math.cos(a) * 0.55], rot: [0, a, 0] }, 0);
      }
    }
    coneRoof(b, [1.68, top + 0.05, 0.72], 0.74, 1.15, [PALETTE.roof, PALETTE.roofDark]);
    if (level < 4) return;
    upperFloor(b, 2.9, 0.9, 2.1, 2.9, [0xf8cd6e, PALETTE.yellow], PALETTE.white);
    for (const x of [-0.95, -0.1]) {
      shutterWindow(b, [x, 3.42, 1.06], 0.34, 0.42, PALETTE.white, PALETTE.teal);
      flowerBox(b, [x, 3.12, 1.16], 0.6, [PALETTE.pink, PALETTE.white]);
    }
    // Letreiro de lua e estrela.
    b.cylinder(0.62, 0.62, 0.12, 0x34508a, { at: [0.18, eave + 0.75, 1.02], rot: [Math.PI / 2, 0, 0] }, 20);
    b.torus(0.62, 0.06, GOLD, { at: [0.18, eave + 0.75, 1.06] });
    b.sphere(0.36, GOLD, { at: [0.11, eave + 0.75, 1.08], scale: [1, 1, 0.2] });
    b.sphere(0.32, 0x34508a, { at: [0.25, eave + 0.82, 1.12], scale: [1, 1, 0.2] });
    ball(b, 0.09, GOLD, { at: [0.45, eave + 0.92, 1.14] });
    pennant(b, [-1.4, eave + 1, 0], 0.8, PALETTE.teal);
  },
  kitchen: (b, level) => {
    walls(b, 2.5, 1.75, 2, [PALETTE.cream, PALETTE.white], CLAY_DARK);
    const eave = EAVES.kitchen[level - 1]!;
    gableRoof(b, 2.5, 2, eave, 1, [0xf2b63f, 0xdb9230]);
    b.box([0.6, 1.2, 0.1], PALETTE.teal, { at: [-0.85, 0.8, 1.02] });
    // Janelão aberto, com as panelas penduradas na viga.
    b.box([1.5, 0.85, 0.06], PALETTE.woodDark, { at: [0.35, 1.3, 1.01] });
    b.box([1.62, 0.1, 0.14], PALETTE.wood, { at: [0.35, 1.74, 1.1] });
    for (const [x, r, color] of [[-0.15, 0.16, PALETTE.iron], [0.3, 0.19, 0xd98247], [0.78, 0.15, PALETTE.stone]] as const) {
      b.box([0.035, 0.24, 0.03], PALETTE.stoneDark, { at: [x, 1.62, 1.12] }, 0);
      b.cylinder(r, r * 0.9, 0.07, color, { at: [x, 1.5 - r, 1.13], rot: [Math.PI / 2, 0, 0] }, 12);
    }
    // Balcão com toalha listrada, tomates e uma travessa de peixe.
    b.box([1.6, 0.1, 0.62], PALETTE.woodLight, { at: [0.35, 0.86, 1.3] });
    for (const x of [-0.35, 1.05]) b.box([0.1, 0.8, 0.1], PALETTE.woodDark, { at: [x, 0.42, 1.5] });
    for (let i = 0; i < 7; i++) {
      const at = -0.31 + i * 0.22;
      b.box([0.22, 0.04, 0.6], i % 2 ? PALETTE.white : PALETTE.red, { at: [at, 0.92, 1.33] }, 0);
      b.box([0.22, 0.34, 0.04], i % 2 ? PALETTE.white : PALETTE.red, { at: [at, 0.76, 1.63] }, 0);
    }
    b.cylinder(0.24, 0.18, 0.07, PALETTE.white, { at: [0.05, 0.97, 1.36] }, 12);
    fish(b, [0.08, 1.05, 1.36], PALETTE.fish, 0.75);
    for (const [x, z] of [[0.68, 1.28], [0.86, 1.4], [0.7, 1.48]] as const) b.sphere(0.1, PALETTE.red, { at: [x, 1.02, z] });
    // Forno de barro com a chaminé e a brasa acesa.
    b.box([1.1, 0.5, 1.2], PALETTE.stone, { at: [1.85, 0.25, 0.1] }, 0.1);
    b.box([1.2, 0.1, 1.3], PALETTE.stoneDark, { at: [1.85, 0.53, 0.1] });
    b.blob(0.62, CLAY, { at: [1.85, 0.72, 0.05], scale: [0.9, 1, 0.95] }, 0.03);
    b.cylinder(0.25, 0.25, 0.14, CLAY_DARK, { at: [1.85, 0.78, 0.6], rot: [Math.PI / 2, 0, 0] }, 14);
    b.cylinder(0.18, 0.18, 0.02, 0x3a2018, { at: [1.85, 0.78, 0.68], rot: [Math.PI / 2, 0, 0] }, 14);
    b.sphere(0.1, 0xff9a3c, { at: [1.85, 0.67, 0.67], scale: [1.3, 0.6, 0.4] });
    const flue = level < 3 ? 1.5 : 2.6;
    b.cylinder(0.17, 0.22, flue, CLAY, { at: [1.85, 1.15 + flue / 2, -0.15] }, 10);
    b.cylinder(0.25, 0.25, 0.12, CLAY_DARK, { at: [1.85, 1.16 + flue, -0.15] }, 10);
    // Panelão no fogo de chão.
    b.cylinder(0.4, 0.32, 0.42, PALETTE.iron, { at: [-1.75, 0.48, 1.05] }, 14);
    b.torus(0.4, 0.05, PALETTE.stoneDark, { at: [-1.75, 0.7, 1.05], rot: [Math.PI / 2, 0, 0] });
    b.cylinder(0.36, 0.36, 0.04, 0xf08a3c, { at: [-1.75, 0.69, 1.05] }, 14);
    for (const [x, z] of [[-0.13, 0.05], [0.12, 0.1], [0.02, -0.14]] as const) b.sphere(0.07, x < 0 ? PALETTE.leafLight : PALETTE.red, { at: [-1.75 + x, 0.72, 1.05 + z] });
    b.cylinder(0.025, 0.025, 0.7, PALETTE.woodLight, { at: [-1.6, 0.98, 0.95], rot: [0.25, 0, -0.35] }, 6);
    for (let i = 0; i < 4; i++) b.cylinder(0.06, 0.06, 0.75, PALETTE.woodDark, { at: [-1.75, 0.1, 1.05], rot: [Math.PI / 2, 0, i * 0.79 + 0.3] }, 6);
    if (level < 2) return;
    awning(b, [0.35, 2.03, 1.42], 1.95, 0.75, [PALETTE.teal, PALETTE.cream]);
    parasol(b, [-1.72, 0, 0.05], 0.55, [PALETTE.red, PALETTE.cream]);
    b.cylinder(0.15, 0.15, 0.05, PALETTE.white, { at: [-1.76, 0.68, 0.1] }, 8);
    ball(b, 0.09, GOLD, { at: [-1.76, 0.74, 0.1] });
    for (const x of [-1.25, 1.35]) lantern(b, [x, 1.62, 1.3]);
    if (level < 3) return;
    // Salão no andar de cima e um segundo forno.
    upperFloor(b, 2.5, 1.1, 2, 1.95, [CLAY, 0xe09468], PALETTE.cream);
    for (const x of [-0.78, 0, 0.78]) shutterWindow(b, [x, 2.6, 1.01], 0.34, 0.6, PALETTE.cream, PALETTE.teal);
    flowerBox(b, [0, 2.22, 1.13], 2.3, [PALETTE.red, PALETTE.yellow]);
    b.box([0.75, 0.42, 0.6], PALETTE.stone, { at: [1.85, 0.21, 1.06] }, 0.08);
    b.blob(0.38, CLAY, { at: [1.85, 0.52, 0.98] }, 0.03, 1);
    b.cylinder(0.15, 0.15, 0.06, 0x3a2018, { at: [1.85, 0.57, 1.33], rot: [Math.PI / 2, 0, 0] }, 10);
    ball(b, 0.08, EMBER, { at: [1.85, 0.51, 1.35], scale: [1.2, 0.6, 0.5] });
    if (level < 4) return;
    // A panela de cobre no alto do telhado.
    const ridge = eave + 1;
    b.cylinder(0.66, 0.54, 0.72, 0xd07a3f, { at: [-0.1, ridge + 0.32, 0] }, 16);
    b.torus(0.66, 0.07, 0xe8a05e, { at: [-0.1, ridge + 0.68, 0], rot: [Math.PI / 2, 0, 0] });
    b.cylinder(0.6, 0.6, 0.06, 0xf6a94a, { at: [-0.1, ridge + 0.67, 0] }, 14);
    for (const s of [-1, 1]) b.box([0.2, 0.1, 0.36], PALETTE.woodDark, { at: [-0.1 + s * 0.74, ridge + 0.45, 0] });
    for (const [x, z, color] of [[-0.35, 0.2, PALETTE.red], [0.05, 0.28, PALETTE.leafLight], [-0.15, -0.15, PALETTE.white], [0.22, -0.05, PALETTE.red]] as const) {
      ball(b, 0.15, color, { at: [-0.1 + x, ridge + 0.73, z] });
    }
    b.cylinder(0.04, 0.05, 1.1, PALETTE.woodLight, { at: [0.3, ridge + 1.1, -0.1], rot: [0, 0, -0.45] }, 6);
    ball(b, 0.13, PALETTE.woodLight, { at: [0.55, ridge + 1.6, -0.1] });
    pennant(b, [-1.25, ridge, 0], 0.8, PALETTE.red);
    bunting(b, [-1.3, eave + 0.05, 1.35], [1.3, eave + 0.05, 1.35], 0.15);
  },
  smokehouse: (b, level) => {
    for (let row = 0; row < 6; row++) {
      for (let i = -2; i <= 2; i++) {
        const tone = (row + i + 8) % 3 === 0 ? PALETTE.stoneDark : PALETTE.stone;
        // Depois do nível 1 o fundo, que a câmera nunca vê, vira uma parede lisa.
        for (const z of level < 2 ? [-0.9, 0.9] : [0.9]) b.box([0.5, 0.32, 0.3], tone, { at: [i * 0.48 + (row % 2) * 0.1, 0.17 + row * 0.32, z] }, 0.1);
      }
      for (let k = -1; k <= 1; k++) {
        for (const x of [-1.15, 1.15]) b.box([0.3, 0.32, 0.55], PALETTE.stone, { at: [x, 0.17 + row * 0.32, k * 0.53] }, 0.1);
      }
    }
    const eave = EAVES.smokehouse[level - 1]!;
    gableRoof(b, 2.4, 2, eave, 1.1, [PALETTE.iron, PALETTE.stoneDark]);
    b.box([0.8, 1.3, 0.12], PALETTE.woodDark, { at: [-0.35, 0.66, 1.07] });
    b.box([0.45, 1.2, 0.45], PALETTE.stoneDark, { at: [0.7, eave + 0.95, -0.3] });
    b.box([0.6, 0.15, 0.6], PALETTE.iron, { at: [0.7, eave + 1.6, -0.3] });
    for (const x of [1.55, 2.35]) b.cylinder(0.06, 0.07, 1.4, PALETTE.woodDark, { at: [x, 0.7, 0.8] });
    b.cylinder(0.04, 0.04, 1, PALETTE.wood, { at: [1.95, 1.35, 0.8], rot: [0, 0, Math.PI / 2] });
    for (const x of [1.7, 1.95, 2.2]) b.sphere(0.16, PALETTE.wood, { at: [x, 1.05, 0.8], scale: [0.45, 1.5, 0.3] });
    if (level < 2) return;
    b.box([2.4, 1.92, 0.3], PALETTE.stoneDark, { at: [0, 0.97, -0.9] });
    // Outra chaminé, mais um varal e lenha.
    b.box([0.5, 1.7, 0.5], CLAY, { at: [-0.6, eave + 1.2, -0.3] });
    for (const y of [1.35, 1.75]) b.box([0.58, 0.12, 0.58], CLAY_DARK, { at: [-0.6, eave + y, -0.3] });
    b.box([0.66, 0.15, 0.66], PALETTE.iron, { at: [-0.6, eave + 2.1, -0.3] });
    for (const x of [-1.4, -2.15]) b.cylinder(0.06, 0.07, 1.5, PALETTE.woodDark, { at: [x, 0.75, 0.95] }, 6);
    b.cylinder(0.04, 0.04, 0.95, PALETTE.wood, { at: [-1.78, 1.45, 0.95], rot: [0, 0, Math.PI / 2] }, 6);
    for (const x of [-1.6, -1.78, -1.96]) ball(b, 0.17, SALMON, { at: [x, 1.12, 0.95], scale: [0.45, 1.6, 0.35] });
    for (let i = 0; i < 6; i++) {
      b.cylinder(0.14, 0.14, 0.75, i % 2 ? PALETTE.wood : PALETTE.woodLight, { at: [-1.62, 0.14 + (i > 2 ? 0.24 : 0) + (i > 4 ? 0.24 : 0), [-0.5, -0.22, 0.06, -0.36, -0.08, -0.22][i]!], rot: [0, 0, Math.PI / 2] }, 6);
    }
    b.box([0.45, 0.45, 0.06], 0x3a2018, { at: [0.6, 1.2, 1.06] }, 0);
    b.box([0.36, 0.36, 0.06], EMBER, { at: [0.6, 1.2, 1.08] }, 0);
    if (level < 3) return;
    // Câmara de defumação de madeira, com a brasa brilhando nas frestas.
    upperFloor(b, 2.4, 1.05, 1.9, 1.95, [PALETTE.wood, PALETTE.woodLight], PALETTE.woodDark);
    for (const x of [-0.75, 0, 0.75]) {
      b.box([0.5, 0.56, 0.06], PALETTE.woodDark, { at: [x, 2.5, 0.96] }, 0);
      for (const y of [-0.16, 0, 0.16]) b.box([0.4, 0.08, 0.06], EMBER, { at: [x, 2.5 + y, 0.98] }, 0);
    }
    b.cylinder(0.04, 0.04, 2.6, PALETTE.woodLight, { at: [0, 2.1, 1.2], rot: [0, 0, Math.PI / 2] }, 6);
    for (let i = 0; i < 5; i++) ball(b, 0.18, i % 2 ? SALMON : GOLD, { at: [-1.05 + i * 0.52, 1.84, 1.2], scale: [0.45, 1.5, 0.35] });
    if (level < 4) return;
    // Forno redondo de tijolo, com chaminé própria.
    roundTower(b, [1.72, 0, 0], 0.62, 3, [0xe08a5e, CLAY], 7);
    for (const y of [1.5, 3]) b.cylinder(0.68, 0.68, 0.14, PALETTE.cream, { at: [1.72, y, 0] }, 14);
    b.cylinder(0.5, 0.78, 0.4, PALETTE.iron, { at: [1.72, 3.26, 0] }, 12);
    b.cylinder(0.24, 0.52, 0.4, PALETTE.stoneDark, { at: [1.72, 3.65, 0] }, 12);
    b.cylinder(0.2, 0.22, 0.75, CLAY, { at: [1.72, 4.1, 0] }, 8);
    b.cylinder(0.3, 0.3, 0.14, PALETTE.cream, { at: [1.72, 4.45, 0] }, 8);
    b.box([0.4, 0.6, 0.06], 0x3a2018, { at: [1.72, 0.9, 0.61] }, 0);
    b.box([0.28, 0.45, 0.06], EMBER, { at: [1.72, 0.87, 0.63] }, 0);
    b.cylinder(0.04, 0.04, 0.4, PALETTE.woodDark, { at: [0.05, eave + 1.3, 0] }, 6);
    fish(b, [0.12, eave + 1.65, 0], GOLD, 1.3);
    b.box([1.5, 0.6, 0.1], PALETTE.cream, { at: [-0.1, eave + 0.5, 1.12], rot: [-0.12, 0, 0] });
    fish(b, [0.02, eave + 0.5, 1.22], SALMON, 1.5);
  },
};

/** Andaime de reforma em volta da casa, até a altura do beiral de cada nível. */
function scaffold(b: ShapeBuilder, eave: number): void {
  const [side, back, front] = [2, -0.9, 1.45];
  const top = eave + 0.75;
  const floors = eave > 2.5 ? [1.45, 2.75] : [1.45];
  for (const x of [-side, 0, side]) b.cylinder(0.06, 0.07, top, PALETTE.woodLight, { at: [x, top / 2, front] }, 6);
  for (const x of [-side, side]) b.cylinder(0.06, 0.07, top, PALETTE.woodLight, { at: [x, top / 2, back] }, 6);
  for (const y of floors) {
    for (let i = 0; i < 2; i++) b.box([side * 2 + 0.3, 0.07, 0.2], i ? PALETTE.wood : PALETTE.woodLight, { at: [0, y, front - 0.12 - i * 0.22] }, 0);
    b.box([side * 2 + 0.2, 0.08, 0.06], PALETTE.woodDark, { at: [0, y + 0.55, front + 0.05] }, 0);
    for (const x of [-side, side]) b.box([0.3, 0.07, front - back], PALETTE.wood, { at: [x, y, (front + back) / 2] }, 0);
  }
  // Travessas em X, lona estendida e escada.
  for (const s of [-1, 1]) b.box([0.07, Math.hypot(1.35, side), 0.05], PALETTE.wood, { at: [-side / 2, 0.75, front + 0.05], rot: [0, 0, s * Math.atan2(side, 1.35)] }, 0);
  const cloth = floors.at(-1)! + 0.5;
  for (let i = 0; i < 5; i++) b.box([0.34, 1.1, 0.04], i % 2 ? PALETTE.white : PALETTE.blue, { at: [0.3 + i * 0.34, cloth, front + 0.1], rot: [0.05 * (i % 2 ? 1 : -1), 0, 0] }, 0);
  b.group({ at: [-1.35, 0, front + 0.14], rot: [-0.04, 0, 0] }, () => {
    for (const x of [-0.17, 0.17]) b.box([0.06, top, 0.06], PALETTE.yellow, { at: [x, top / 2, 0] }, 0);
    for (let y = 0.25; y < top - 0.1; y += 0.3) b.box([0.34, 0.05, 0.05], PALETTE.yellow, { at: [0, y, 0] }, 0);
  });
  // Balde de tinta esquecido na tábua.
  b.cylinder(0.13, 0.1, 0.22, PALETTE.red, { at: [-0.45, floors[0]! + 0.15, front - 0.2] }, 8);
}

/** Com `renovating`, o andaime entra na mesma malha: não custa outro desenho. */
export function createBuildingModel(id: BuildingId, level = 1, renovating = false) {
  const builder = new ShapeBuilder();
  MODELS[id](builder, level);
  if (renovating) scaffold(builder, EAVES[id][level - 1]!);
  return builder.build(id);
}

export function createConstructionSite() {
  const b = new ShapeBuilder().box([3, 0.14, 2.3], PALETTE.path, { at: [0, 0.07, 0] });
  for (const x of [-1.3, 0, 1.3]) for (const z of [-0.9, 0.9]) b.cylinder(0.07, 0.08, 1.8, PALETTE.woodLight, { at: [x, 0.9, z] });
  for (const z of [-0.9, 0.9]) for (const y of [0.9, 1.7]) b.box([2.8, 0.09, 0.14], PALETTE.wood, { at: [0, y, z] });
  for (let i = 0; i < 4; i++) b.box([1.5, 0.1, 0.22], PALETTE.woodDark, { at: [-0.5, 0.2 + i * 0.1, 0.2 + (i % 2) * 0.12], rot: [0, 0.3, 0] });
  for (let i = 0; i < 6; i++) b.box([0.34, 0.24, 0.26], PALETTE.stone, { at: [0.7 + (i % 3) * 0.3, 0.25 + Math.floor(i / 3) * 0.24, -0.3] });
  return b.build('site');
}

export function createLotSign() {
  return new ShapeBuilder()
    .cylinder(0.06, 0.07, 0.8, PALETTE.woodDark, { at: [0, 0.4, 0] })
    .box([0.85, 0.45, 0.08], PALETTE.woodLight, { at: [0, 0.85, 0] })
    .box([0.55, 0.06, 0.03], PALETTE.woodDark, { at: [0, 0.93, 0.05] }, 0.01)
    .box([0.4, 0.06, 0.03], PALETTE.woodDark, { at: [0, 0.78, 0.05] }, 0.01)
    .build('lot-sign');
}
