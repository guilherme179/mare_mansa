import { Color, DataTexture, LinearFilter, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { PALETTE } from '../../config/palette';
import type { AreaId } from '../../config/areas';
import { LAYOUT, TERRAIN } from '../../config/world';
import type { Entity } from '../../entities/Entity';
import { shoreDistance, terrainHeight } from '../../world/terrain';
import { createRoadMap, type Region } from './roadMap';
import { drawRoads } from './roadShader';

const LAND: Region = { width: 126, depth: 76, centerU: 0, centerV: -22, step: 0.25 };
/** A malha pode ser mais larga que a pintura: o relevo é suave. */
const MESH_STEP = 0.5;
/** Quadras planas viram dois triângulos: o miolo da ilha é quase todo assim. */
const BLOCK = 6;

/** Areia e grama pintadas em uma textura vista de cima. */
function createGround(): DataTexture {
  const columns = Math.round(LAND.width / LAND.step);
  const rows = Math.round(LAND.depth / LAND.step);
  const pixels = new Uint8Array(columns * rows * 4);
  const color = new Color();
  const other = new Color();
  const blend = (hex: number, from: number, to: number, x: number): void => {
    const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
    color.lerp(other.setHex(hex), t * t * (3 - 2 * t));
  };
  // A textura começa embaixo, no lado da câmera.
  for (let i = 0; i < columns * rows; i++) {
    const u = LAND.centerU - LAND.width / 2 + ((i % columns) + 0.5) * LAND.step;
    const v = LAND.centerV + LAND.depth / 2 - (Math.floor(i / columns) + 0.5) * LAND.step;
    const d = shoreDistance(u, v);
    const patch = Math.sin(u * 0.55 + Math.sin(v * 0.4) * 2) * Math.sin(v * 0.7 + Math.sin(u * 0.32));
    color.setHex(PALETTE.seabed);
    blend(PALETTE.wetSand, -2.2, -0.5, d);
    blend(PALETTE.sand, 0.05, 0.7, d);
    blend(PALETTE.grass, 1.9, 2.5, d + patch * 0.45);
    // As manchas escuras somem aos poucos perto da areia.
    blend(PALETTE.grassDark, 0.1, 0.8, patch * Math.min(1, Math.max(0, (d - 2.4) / 1.6)));
    const hex = color.getHex();
    pixels.set([hex >> 16, (hex >> 8) & 255, hex & 255, 255], i * 4);
  }
  const texture = new DataTexture(pixels, columns, rows);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function createLand(): PlaneGeometry {
  const [columns, rows] = [LAND.width / MESH_STEP, LAND.depth / MESH_STEP];
  const geometry = new PlaneGeometry(LAND.width, LAND.depth, columns, rows);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(LAND.centerU, 0, LAND.centerV);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) position.setY(i, terrainHeight(position.getX(i), position.getZ(i)));

  const at = (x: number, y: number): number => y * (columns + 1) + x;
  const kept: number[] = [];
  /** Dois triângulos de um retângulo da malha; fora os que ficam abaixo do limite visível. */
  const quad = (x: number, y: number, size: [number, number]): void => {
    const [a, b, c, d] = [at(x, y), at(x, y + size[1]), at(x + size[0], y + size[1]), at(x + size[0], y)];
    for (const tri of [[a, b, d], [b, c, d]]) if (tri.some((k) => position.getY(k) > TERRAIN.minHeight + 0.01)) kept.push(...tri);
  };
  for (let y = 0; y < rows; y += BLOCK) {
    for (let x = 0; x < columns; x += BLOCK) {
      const size: [number, number] = [Math.min(BLOCK, columns - x), Math.min(BLOCK, rows - y)];
      const level = position.getY(at(x, y));
      let flat = true;
      for (let j = 0; flat && j <= size[1]; j++) for (let i = 0; i <= size[0]; i++) if (Math.abs(position.getY(at(x + i, y + j)) - level) > 1e-4) flat = false;
      if (flat) quad(x, y, size);
      else for (let j = 0; j < size[1]; j++) for (let i = 0; i < size[0]; i++) quad(x + i, y + j, [1, 1]);
    }
  }
  geometry.setIndex(kept);
  geometry.computeVertexNormals();
  return geometry;
}

export interface TerrainEntity extends Entity {
  /** Desenha as trilhas das áreas abertas. */
  setOpenAreas(ids: readonly AreaId[]): void;
  /** Piso das ruas, de 1 a 4. */
  setRoads(level: number): void;
}

export function createTerrain(): TerrainEntity {
  const roads = createRoadMap(LAND, LAYOUT.paths);
  const level = { value: 1 };
  const material = new MeshStandardMaterial({ map: createGround(), roughness: 0.95 });
  drawRoads(material, roads.texture, level);
  const mesh = new Mesh(createLand(), material);
  mesh.name = 'terrain';
  mesh.receiveShadow = true;
  return {
    object: mesh,
    setOpenAreas: (ids) => roads.draw(ids.flatMap((id) => LAYOUT.areaPaths[id])),
    setRoads(value) {
      level.value = value;
    },
  };
}
