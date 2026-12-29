import { Group } from 'three';
import { CAMERA } from '../config/camera';
import { LAYOUT } from '../config/world';
import { createBobber, type BobberEntity } from '../entities/Bobber';
import { createFishingBoat, createRowboat, type BoatEntity } from '../entities/Boat';
import { createCabin } from '../entities/Cabin';
import { createDock } from '../entities/Dock';
import type { Entity } from '../entities/Entity';
import { createLighthouse } from '../entities/Lighthouse';
import { createProps } from '../entities/Props';
import { createSeagulls } from '../entities/Seagulls';
import { createStall } from '../entities/Stall';
import { createTerrain } from '../render/environment/Terrain';
import { createVegetation } from '../render/environment/Vegetation';
import { createWater } from '../render/environment/Water';
import { terrainHeight } from '../world/terrain';

function placed(entity: Entity, at: { u: number; v: number; rotation: number }): Entity {
  entity.object.position.set(at.u, terrainHeight(at.u, at.v), at.v);
  entity.object.rotation.y = at.rotation;
  return entity;
}

/** Monta a vila. O grupo raiz usa o plano (u, v) alinhado à tela. */
export interface VillageScene extends Entity {
  boat: BoatEntity;
  bobber: BobberEntity;
}

export function createVillageScene(): VillageScene {
  const boat = createFishingBoat();
  const bobber = createBobber();
  const entities: Entity[] = [
    { object: createTerrain() },
    createWater(),
    createVegetation(),
    placed(createCabin(), LAYOUT.cabin),
    placed(createStall(), LAYOUT.stall),
    createDock(),
    boat,
    bobber,
    createRowboat(),
    createLighthouse(),
    createSeagulls(),
    ...createProps(),
  ];
  const root = new Group();
  root.rotation.y = CAMERA.azimuth;
  root.add(...entities.map((e) => e.object));
  return {
    boat,
    bobber,
    object: root,
    update: (dt, time) => {
      for (const entity of entities) entity.update?.(dt, time);
    },
  };
}
