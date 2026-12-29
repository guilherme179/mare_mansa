import { BoxGeometry, Group, Mesh, MeshBasicMaterial, type Object3D } from 'three';
import { PALETTE } from '../config/palette';
import { PLACES, type PlaceId } from '../config/village';
import { ShapeBuilder } from '../render/ShapeBuilder';
import { terrainHeight } from '../world/terrain';
import { fish, gableRoof, walls } from './buildingModels';
import type { Entity } from './Entity';

function house(b: ShapeBuilder, wall: [number, number], trim: number, roof: [number, number]): void {
  walls(b, 2.6, 1.7, 2, wall, trim);
  gableRoof(b, 2.6, 2, 1.9, 0.95, roof);
  b.box([0.65, 1.2, 0.1], trim, { at: [-0.55, 0.8, 1.02] });
  b.sphere(0.05, PALETTE.yellow, { at: [-0.35, 0.8, 1.09] });
  b.box([0.7, 0.6, 0.08], PALETTE.glass, { at: [0.6, 1.15, 1.02] });
  b.box([0.8, 0.14, 0.2], PALETTE.wood, { at: [0.6, 0.8, 1.08] });
  for (let i = -2; i <= 2; i++) b.sphere(0.08, i % 2 ? PALETTE.pink : PALETTE.red, { at: [0.6 + i * 0.15, 0.92, 1.12] });
  b.box([0.35, 0.8, 0.35], PALETTE.stone, { at: [0.8, 2.8, -0.35] });
}

const MODELS: Record<PlaceId, (b: ShapeBuilder) => void> = {
  tackle: (b) => {
    walls(b, 2.9, 1.8, 2.1, [PALETTE.wood, PALETTE.woodLight], PALETTE.woodDark);
    gableRoof(b, 2.9, 2.1, 2, 0.9, [PALETTE.pine, PALETTE.teal]);
    b.box([0.7, 1.3, 0.1], PALETTE.teal, { at: [-0.8, 0.85, 1.07] });
    b.box([1.3, 0.75, 0.08], PALETTE.glass, { at: [0.55, 1.15, 1.07] });
    b.box([1.6, 0.12, 0.55], PALETTE.woodDark, { at: [0.55, 0.72, 1.3] });
    for (let i = 0; i < 4; i++) b.sphere(0.1, [PALETTE.red, PALETTE.yellow][i % 2]!, { at: [0.05 + i * 0.34, 0.88, 1.35] });
    // Varas encostadas e placa com peixe.
    b.cylinder(0.3, 0.26, 0.55, PALETTE.woodDark, { at: [1.85, 0.3, 0.8] }, 12);
    for (let i = 0; i < 4; i++) b.cylinder(0.02, 0.03, 2.1, PALETTE.woodLight, { at: [1.7 + i * 0.11, 1.3, 0.8], rot: [0, 0, -0.12 + i * 0.08] }, 6);
    b.box([1.5, 0.55, 0.12], PALETTE.cream, { at: [0, 2.35, 1.3] });
    fish(b, [0.08, 2.35, 1.4], PALETTE.blue, 1.2);
  },
  restaurant: (b) => {
    walls(b, 3.3, 1.9, 2.3, [PALETTE.plaster, PALETTE.plasterDark], PALETTE.roofDark);
    gableRoof(b, 3.3, 2.3, 2.1, 1.05, [PALETTE.roof, PALETTE.roofDark]);
    b.box([0.75, 1.35, 0.1], PALETTE.roofDark, { at: [0, 0.87, 1.17] });
    for (const x of [-1.05, 1.05]) b.box([0.75, 0.65, 0.08], PALETTE.glass, { at: [x, 1.2, 1.17] });
    for (let i = 0; i < 9; i++) b.box([0.36, 0.08, 0.8], i % 2 ? PALETTE.white : PALETTE.red, { at: [-1.44 + i * 0.36, 1.82, 1.5], rot: [0.32, 0, 0] });
    for (const x of [-1.3, 1.3]) {
      b.cylinder(0.05, 0.08, 0.65, PALETTE.iron, { at: [x, 0.33, 2.5] });
      b.cylinder(0.45, 0.45, 0.07, PALETTE.cream, { at: [x, 0.68, 2.5] }, 16);
      b.sphere(0.12, PALETTE.fish, { at: [x, 0.77, 2.5], scale: [1.4, 0.5, 0.8] });
      for (const dx of [-0.65, 0.65]) b.box([0.34, 0.1, 0.34], PALETTE.wood, { at: [x + dx, 0.4, 2.5] }).box([0.08, 0.4, 0.08], PALETTE.woodDark, { at: [x + dx, 0.2, 2.5] });
    }
  },
  cida: (b) => house(b, [PALETTE.pink, 0xf6a9b8], PALETTE.cream, [PALETTE.roofDark, PALETTE.red]),
  blueHouse: (b) => house(b, [PALETTE.blue, 0x6ea3d8], PALETTE.white, [PALETTE.woodDark, PALETTE.wood]),
  yellowHouse: (b) => house(b, [PALETTE.yellow, 0xf8cd6e], PALETTE.teal, [PALETTE.roof, PALETTE.roofDark]),
};

export interface PlacesEntity extends Entity {
  /** Volumes invisíveis para clique; `userData.placeId` identifica o lugar. */
  readonly pickables: Object3D[];
}

export function createPlaces(): PlacesEntity {
  const group = new Group();
  const hidden = new MeshBasicMaterial({ visible: false });
  const pickables: Object3D[] = [];
  for (const [id, place] of Object.entries(PLACES)) {
    const builder = new ShapeBuilder();
    MODELS[id as PlaceId](builder);
    const root = new Group();
    root.position.set(place.u, terrainHeight(place.u, place.v), place.v);
    root.rotation.y = place.rotation;
    const hit = new Mesh(new BoxGeometry(3.4, 2.8, 2.6), hidden);
    hit.position.y = 1.4;
    hit.userData.placeId = id;
    pickables.push(hit);
    root.add(builder.build(id), hit);
    group.add(root);
  }
  return { object: group, pickables };
}
