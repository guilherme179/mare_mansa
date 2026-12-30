import { Group, type Object3D } from 'three';
import { LAYOUT } from '../config/world';
import type { FestivalId } from '../data/festivals';
import { ShapeBuilder } from '../render/ShapeBuilder';
import type { Entity } from './Entity';

export interface FestivalBoatEntity extends Entity {
  /** Atraca com a festa dada, ou parte se for null. `instant` pula a viagem. */
  setFestival(id: FestivalId | null, instant?: boolean): void;
  /** Volume para toque, só enquanto está atracado. */
  readonly pickables: Object3D[];
}

/** O Barco da Festa: atraca ao lado do cais nos dias de festa, enfeitado com o tema dela. */
export function createFestivalBoat(): FestivalBoatEntity {
  const { u, v, rotation } = LAYOUT.festivalBoat;
  const group = new Group();
  const mesh = new ShapeBuilder().box([1.6, 0.8, 4], 0xd9534a, { at: [0, 0.4, 0] }).build('festival-boat');
  group.add(mesh);
  group.position.set(u, 0, v);
  group.rotation.y = rotation;
  group.visible = false;
  const pickables: Object3D[] = [];
  return {
    object: group,
    pickables,
    setFestival(id) {
      group.visible = !!id;
      pickables.splice(0, pickables.length, ...(id ? [mesh] : []));
    },
  };
}
