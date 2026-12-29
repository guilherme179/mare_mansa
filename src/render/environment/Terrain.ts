import { Color, DataTexture, LinearFilter, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { PALETTE } from '../../config/palette';
import type { AreaId } from '../../config/areas';
import { LAYOUT, TERRAIN } from '../../config/world';
import type { Entity } from '../../entities/Entity';
import { distanceToPaths, shoreDistance, terrainHeight } from '../../world/terrain';

/** A malha pode ser mais larga que a pintura: o relevo é suave, os caminhos não. */
const SIZE = { width: 104, depth: 64, centerU: 0, centerV: -21, step: 0.5, paintStep: 0.25 };

type Paths = readonly (readonly (readonly [number, number])[])[];

/** Areia, grama e caminhos pintados em uma textura vista de cima. `paint` acrescenta as trilhas das áreas abertas. */
function createGround(): { texture: DataTexture; paint(open: readonly AreaId[]): void } {
  const columns = Math.round(SIZE.width / SIZE.paintStep);
  const rows = Math.round(SIZE.depth / SIZE.paintStep);
  const pixels = new Uint8Array(columns * rows * 4);
  const color = new Color();
  const other = new Color();
  const blend = (hex: number, from: number, to: number, x: number): void => {
    const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
    color.lerp(other.setHex(hex), t * t * (3 - 2 * t));
  };

  // A textura começa embaixo, no lado da câmera.
  const at = (i: number): [number, number] => [
    SIZE.centerU - SIZE.width / 2 + ((i % columns) + 0.5) * SIZE.paintStep,
    SIZE.centerV + SIZE.depth / 2 - (Math.floor(i / columns) + 0.5) * SIZE.paintStep,
  ];
  const patchAt = (u: number, v: number): number => Math.sin(u * 0.9 + Math.sin(v * 0.7) * 2) * Math.sin(v * 1.1 + Math.sin(u * 0.5));
  const paintPath = (u: number, v: number, paths: Paths): void => blend(PALETTE.path, -0.85, -0.45, -distanceToPaths(u, v, paths) + patchAt(u, v) * 0.12);
  const write = (i: number): void => {
    const hex = color.getHex();
    pixels.set([hex >> 16, (hex >> 8) & 255, hex & 255, 255], i * 4);
  };

  for (let i = 0; i < columns * rows; i++) {
    const [u, v] = at(i);
    const d = shoreDistance(u, v);
    const patch = patchAt(u, v);
    color.setHex(PALETTE.seabed);
    blend(PALETTE.wetSand, -2.2, -0.5, d);
    blend(PALETTE.sand, 0.05, 0.7, d);
    blend(PALETTE.grass, 1.9, 2.5, d + patch * 0.45);
    if (d > 2.5) blend(PALETTE.grassDark, 0.1, 0.8, patch);
    paintPath(u, v, LAYOUT.paths);
    write(i);
  }
  const closed = pixels.slice();

  /** Só os pontos perto das trilhas novas: refazer o chão inteiro travaria a tela. */
  const paintTrails = (paths: Paths): void => {
    const ends = paths.flat();
    const [us, vs] = [ends.map((p) => p[0]), ends.map((p) => p[1])];
    const column = (u: number): number => Math.round((u - SIZE.centerU + SIZE.width / 2) / SIZE.paintStep);
    const row = (v: number): number => Math.round((SIZE.centerV + SIZE.depth / 2 - v) / SIZE.paintStep);
    for (let y = row(Math.max(...vs) + 1); y <= row(Math.min(...vs) - 1); y++) {
      for (let x = column(Math.min(...us) - 1); x <= column(Math.max(...us) + 1); x++) {
        const i = y * columns + x;
        const [r, g, b] = pixels.subarray(i * 4, i * 4 + 3);
        color.setHex((r! << 16) | (g! << 8) | b!);
        paintPath(...at(i), paths);
        write(i);
      }
    }
  };
  const texture = new DataTexture(pixels, columns, rows);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return {
    texture,
    paint(open) {
      pixels.set(closed);
      for (const id of open) paintTrails(LAYOUT.areaPaths[id]);
      texture.needsUpdate = true;
    },
  };
}

export interface TerrainEntity extends Entity {
  setOpenAreas(ids: readonly AreaId[]): void;
}

export function createTerrain(): TerrainEntity {
  const geometry = new PlaneGeometry(SIZE.width, SIZE.depth, SIZE.width / SIZE.step, SIZE.depth / SIZE.step);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(SIZE.centerU, 0, SIZE.centerV);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) position.setY(i, terrainHeight(position.getX(i), position.getZ(i)));

  // Descarta o que fica abaixo do limite visível para economizar triângulos.
  const index = geometry.index!;
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (tri.some((k) => position.getY(k) > TERRAIN.minHeight + 0.01)) kept.push(...tri);
  }
  geometry.setIndex(kept);
  geometry.computeVertexNormals();

  const ground = createGround();
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ map: ground.texture, roughness: 0.95 }));
  mesh.name = 'terrain';
  mesh.receiveShadow = true;
  return { object: mesh, setOpenAreas: ground.paint };
}
