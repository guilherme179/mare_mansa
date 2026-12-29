import { describe, expect, it } from 'vitest';
import { OLD_SPOTS } from '../src/config/decorations';
import { AREA_EDGES, EDGES as VILLAGE_EDGES, NODES, PLACES } from '../src/config/village';
import { LAYOUT } from '../src/config/world';
import { gardenDistance, terrainHeight } from '../src/world/terrain';
import { waveHeight } from '../src/world/waves';

const EDGES = [...VILLAGE_EDGES, ...Object.values(AREA_EDGES).flat()];

describe('terreno e ondas', () => {
  it('coloca construções e árvores em terra firme', () => {
    const spots: (readonly [number, number])[] = [
      [LAYOUT.cabin.u, LAYOUT.cabin.v],
      [LAYOUT.stall.u, LAYOUT.stall.v],
      ...LAYOUT.lots.map((l) => [l.u, l.v] as const),
      ...Object.values(PLACES).map((p) => [p.u, p.v] as const),
      ...Object.values(NODES),
      ...LAYOUT.roundTrees,
      ...LAYOUT.pines,
      ...LAYOUT.bushes,
    ];
    for (const [u, v] of spots) expect(terrainHeight(u, v), `${u},${v}`).toBeGreaterThan(0.2);
  });

  it('deixa o barco e as boias em água', () => {
    expect(terrainHeight(LAYOUT.boat.u, LAYOUT.boat.v)).toBeLessThan(-0.8);
    for (const [u, v] of LAYOUT.buoys) expect(terrainHeight(u, v), `${u},${v}`).toBeLessThan(-0.5);
  });

  it('mantém o farol dentro do ilhéu', () => {
    expect(terrainHeight(LAYOUT.lighthouse.u, LAYOUT.lighthouse.v)).toBeGreaterThan(0.1);
  });

  it('leva o cais da terra até o mar', () => {
    const { u, startV, length } = LAYOUT.dock;
    expect(terrainHeight(u, startV)).toBeGreaterThan(0);
    expect(terrainHeight(u, startV + length)).toBeLessThan(-0.5);
  });

  it('deixa a horta plana e sem nada por cima', () => {
    const { garden, dock, stall, cabin } = LAYOUT;
    const [cos, sin] = [Math.cos(garden.rotation), Math.sin(garden.rotation)];
    for (const x of [-0.5, 0, 0.5]) {
      for (const z of [-0.5, 0, 0.5]) {
        const [dx, dz] = [x * garden.width, z * garden.depth];
        const [u, v] = [garden.u + dx * cos + dz * sin, garden.v - dx * sin + dz * cos];
        expect(gardenDistance(u, v)).toBeLessThan(0.01);
        expect(terrainHeight(u, v), `${u},${v}`).toBeGreaterThan(0.55);
      }
    }
    // Os volumes de toque dos terrenos medem 3,4 × 2,8; os dos lugares, 3,4 × 2,6.
    const houses = [...LAYOUT.lots, ...Object.values(PLACES), stall, cabin];
    for (const { u, v, rotation } of houses) {
      for (let x = -1.7; x <= 1.7; x += 0.34) {
        for (let z = -1.4; z <= 1.4; z += 0.28) {
          const at = [u + x * Math.cos(rotation) + z * Math.sin(rotation), v - x * Math.sin(rotation) + z * Math.cos(rotation)] as const;
          expect(gardenDistance(...at), `${u},${v}`).toBeGreaterThan(0);
        }
      }
    }
    const free: (readonly [number, number, number])[] = [
      ...Object.values(OLD_SPOTS).map((d) => [d.u, d.v, 0.6] as const),
      ...[...LAYOUT.roundTrees, ...LAYOUT.pines, ...LAYOUT.bushes, ...LAYOUT.rocks].map(([u, v]) => [u, v, 0.6] as const),
      ...[...LAYOUT.crates, ...LAYOUT.barrels, ...LAYOUT.lanterns].map(([u, v]) => [u, v, 0.3] as const),
      [dock.u + dock.width / 2, dock.startV, 0.5],
    ];
    for (const [u, v, room] of free) expect(gardenDistance(u, v), `${u},${v}`).toBeGreaterThan(room);
  });

  it('não deixa morador atravessar a horta', () => {
    for (const [from, to] of EDGES) {
      const [[au, av], [bu, bv]] = [NODES[from], NODES[to]];
      for (let t = 0; t <= 1; t += 0.05) {
        expect(gardenDistance(au + (bu - au) * t, av + (bv - av) * t), `${from} a ${to}`).toBeGreaterThan(0.4);
      }
    }
  });

  it('não deixa morador atravessar construção, terreno nem árvore', () => {
    const houses = [...LAYOUT.lots, ...Object.values(PLACES), LAYOUT.stall, LAYOUT.cabin];
    for (const [from, to] of EDGES) {
      const [[au, av], [bu, bv]] = [NODES[from], NODES[to]];
      for (let t = 0; t <= 1; t += 0.05) {
        const [u, v] = [au + (bu - au) * t, av + (bv - av) * t];
        for (const h of houses) {
          const [du, dv, cos, sin] = [u - h.u, v - h.v, Math.cos(h.rotation), Math.sin(h.rotation)];
          // Folga até as paredes: 3,5 de largura por 2,6 de fundo, com a frente um pouco adiantada.
          const x = Math.max(0, Math.abs(du * cos - dv * sin) - 1.75);
          const z = Math.max(0, Math.abs(du * sin + dv * cos - 0.05) - 1.3);
          expect(Math.hypot(x, z), `${from} a ${to}, perto de ${h.u},${h.v}`).toBeGreaterThan(0.3);
        }
        for (const [tu, tv] of [...LAYOUT.roundTrees, ...LAYOUT.pines, ...LAYOUT.bushes]) expect(Math.hypot(u - tu, v - tv), `${from} a ${to}`).toBeGreaterThan(0.7);
        for (const d of Object.values(OLD_SPOTS)) expect(Math.hypot(u - d.u, v - d.v), `${from} a ${to}`).toBeGreaterThan(0.5);
      }
    }
  });

  it('move a água ao longo do tempo, sem ondas em terra', () => {
    expect(waveHeight(4, 10, 0)).not.toBeCloseTo(waveHeight(4, 10, 1), 3);
    expect(waveHeight(0, -8, 1)).toBeCloseTo(0);
  });
});
