import { describe, expect, it } from 'vitest';
import { NODES, PLACES } from '../src/config/village';
import { LAYOUT } from '../src/config/world';
import { terrainHeight } from '../src/world/terrain';
import { waveHeight } from '../src/world/waves';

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

  it('move a água ao longo do tempo, sem ondas em terra', () => {
    expect(waveHeight(4, 10, 0)).not.toBeCloseTo(waveHeight(4, 10, 1), 3);
    expect(waveHeight(0, -8, 1)).toBeCloseTo(0);
  });
});
