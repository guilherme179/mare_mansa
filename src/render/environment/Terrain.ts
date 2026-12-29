import { BufferAttribute, Color, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { PALETTE } from '../../config/palette';
import { LAYOUT, TERRAIN } from '../../config/world';
import { shoreDistance, terrainHeight } from '../../world/terrain';

const SIZE = { width: 62, depth: 46, centerU: 0, centerV: -12, step: 0.25 };

export function distanceToPaths(u: number, v: number): number {
  let best = Infinity;
  for (const path of LAYOUT.paths) {
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1]!;
      const [bx, by] = path[i]!;
      const dx = bx - ax;
      const dy = by - ay;
      const t = Math.min(1, Math.max(0, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)));
      best = Math.min(best, Math.hypot(u - ax - dx * t, v - ay - dy * t));
    }
  }
  return best;
}

export function createTerrain(): Mesh {
  const geometry = new PlaneGeometry(
    SIZE.width,
    SIZE.depth,
    Math.round(SIZE.width / SIZE.step),
    Math.round(SIZE.depth / SIZE.step),
  );
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(SIZE.centerU, 0, SIZE.centerV);

  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const color = new Color();
  const other = new Color();
  const blend = (hex: number, from: number, to: number, x: number): void => {
    const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
    color.lerp(other.setHex(hex), t * t * (3 - 2 * t));
  };

  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i);
    const v = position.getZ(i);
    const h = terrainHeight(u, v);
    position.setY(i, h);

    const d = shoreDistance(u, v);
    const patch = Math.sin(u * 0.9 + Math.sin(v * 0.7) * 2) * Math.sin(v * 1.1 + Math.sin(u * 0.5));
    color.setHex(PALETTE.seabed);
    blend(PALETTE.wetSand, -2.2, -0.5, d);
    blend(PALETTE.sand, 0.05, 0.7, d);
    blend(PALETTE.grass, 1.9, 2.5, d + patch * 0.45);
    if (d > 2.5) blend(PALETTE.grassDark, 0.1, 0.8, patch);
    blend(PALETTE.path, -0.85, -0.45, -distanceToPaths(u, v) + patch * 0.12);
    colors.set([color.r, color.g, color.b], i * 3);
  }

  // Descarta o que fica abaixo do limite visível para economizar triângulos.
  const index = geometry.index!;
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (tri.some((k) => position.getY(k) > TERRAIN.minHeight + 0.01)) kept.push(...tri);
  }
  geometry.setIndex(kept);
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();

  const mesh = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  mesh.name = 'terrain';
  mesh.receiveShadow = true;
  return mesh;
}
