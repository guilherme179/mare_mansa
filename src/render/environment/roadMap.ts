import { DataTexture, LinearFilter } from 'three';
import { toSegment, type Path } from '../../world/curves';
import { ROAD_MAP } from './roadShader';

export interface Region {
  width: number;
  depth: number;
  centerU: number;
  centerV: number;
  /** Lado de um ponto da textura. */
  step: number;
}

/** Quanto as esquinas se arredondam. */
const ROUND = 0.9;

/**
 * Distâncias até as ruas, vistas de cima: até a beira, até o meio e a meia largura.
 * O shader do chão desenha a rua a partir delas.
 */
export function createRoadMap(region: Region, streets: readonly Path[]): { texture: DataTexture; draw(trails: readonly Path[]): void } {
  const { width, depth, centerU, centerV, step } = region;
  const [columns, rows] = [Math.round(width / step), Math.round(depth / step)];
  const pixels = new Uint8Array(columns * rows * 4);
  // Positivo dentro da rua.
  const edge = new Float32Array(columns * rows).fill(-ROAD_MAP.edge);
  const middle = new Float32Array(columns * rows).fill(ROAD_MAP.center);
  const half = new Float32Array(columns * rows);
  const mine = new Float32Array(columns * rows).fill(Infinity);

  const add = ({ points, half: size }: Path): void => {
    const reach = size + ROAD_MAP.edge;
    const touched: number[] = [];
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1]!, points[i]!];
      const column = (u: number): number => Math.min(columns - 1, Math.max(0, Math.round((u - centerU + width / 2) / step)));
      const row = (v: number): number => Math.min(rows - 1, Math.max(0, Math.round((centerV + depth / 2 - v) / step)));
      for (let y = row(Math.max(a[1], b[1]) + reach); y <= row(Math.min(a[1], b[1]) - reach); y++) {
        for (let x = column(Math.min(a[0], b[0]) - reach); x <= column(Math.max(a[0], b[0]) + reach); x++) {
          const at = y * columns + x;
          const distance = toSegment(centerU - width / 2 + (x + 0.5) * step, centerV + depth / 2 - (y + 0.5) * step, a, b);
          if (mine[at] === Infinity) touched.push(at);
          if (distance < mine[at]!) mine[at] = distance;
        }
      }
    }
    for (const at of touched) {
      const inside = size - mine[at]!;
      if (inside > edge[at]!) [middle[at], half[at]] = [mine[at]!, size];
      // Máximo com emenda suave: onde duas ruas se encontram, a esquina sai redonda.
      const h = Math.max(ROUND - Math.abs(inside - edge[at]!), 0) / ROUND;
      edge[at] = Math.max(inside, edge[at]!) + (edge[at]! > -ROAD_MAP.edge ? (h * h * ROUND) / 4 : 0);
      mine[at] = Infinity;
    }
  };
  const byte = (x: number): number => Math.round(Math.min(1, Math.max(0, x)) * 255);
  const write = (): void => {
    for (let i = 0; i < edge.length; i++) {
      pixels[i * 4] = byte(edge[i]! / ROAD_MAP.edge / 2 + 0.5);
      pixels[i * 4 + 1] = byte(middle[i]! / ROAD_MAP.center);
      pixels[i * 4 + 2] = byte(half[i]! / ROAD_MAP.center);
    }
  };

  streets.forEach(add);
  const village = [edge, middle, half].map((a) => a.slice());
  write();
  const texture = new DataTexture(pixels, columns, rows);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return {
    texture,
    draw(trails) {
      [edge, middle, half].forEach((a, i) => a.set(village[i]!));
      trails.forEach(add);
      write();
      texture.needsUpdate = true;
    },
  };
}
