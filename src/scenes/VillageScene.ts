import { Group } from 'three';
import { CAMERA } from '../config/camera';
import { LAYOUT } from '../config/world';
import { createFishingBoat, createRowboat, type BoatEntity } from '../entities/Boat';
import { createCabin } from '../entities/Cabin';
import { createDecorations, type DecorationsEntity } from '../entities/Decorations';
import { createDock } from '../entities/Dock';
import type { Entity } from '../entities/Entity';
import { createGarden, type GardenEntity } from '../entities/Garden';
import { createJumpingFish } from '../entities/JumpingFish';
import { createPlaces, type PlacesEntity } from '../entities/Places';
import { createResidents, type ResidentsEntity } from '../entities/Residents';
import { createLots, type LotsEntity } from '../entities/Lots';
import { createLighthouse } from '../entities/Lighthouse';
import { createFestivalBoat, type FestivalBoatEntity } from '../entities/FestivalBoat';
import { createFishingStage, type FishingStage } from '../entities/fishing/FishingStage';
import { createProps } from '../entities/Props';
import { createSeaSpots, type SeaSpotsEntity } from '../entities/SeaSpots';
import { createSeagulls } from '../entities/Seagulls';
import { createStall } from '../entities/Stall';
import { createStreetFurniture, type StreetFurnitureEntity } from '../entities/StreetFurniture';
import { createTerrain } from '../render/environment/Terrain';
import { createVegetation, type VegetationEntity } from '../render/environment/Vegetation';
import { createSky, type SkyEntity } from '../render/environment/Sky';
import { createWater, type WaterEntity } from '../render/environment/Water';
import type { AreaId } from '../config/areas';
import { createWilds, type WildsEntity } from '../entities/Wilds';
import { terrainHeight } from '../world/terrain';

function placed(entity: Entity, at: { u: number; v: number; rotation: number }): Entity {
  entity.object.position.set(at.u, terrainHeight(at.u, at.v), at.v);
  entity.object.rotation.y = at.rotation;
  return entity;
}

/** Monta a vila. O grupo raiz usa o plano (u, v) alinhado à tela. */
export interface VillageScene extends Entity {
  boat: BoatEntity;
  festivalBoat: FestivalBoatEntity;
  seaSpots: SeaSpotsEntity;
  fishing: FishingStage;
  sky: SkyEntity;
  water: WaterEntity;
  lots: LotsEntity;
  decorations: DecorationsEntity;
  places: PlacesEntity;
  residents: ResidentsEntity;
  garden: GardenEntity;
  wilds: WildsEntity;
  /** Trilhas, terrenos e passeios das áreas já abertas. */
  setOpenAreas(ids: readonly AreaId[]): void;
  /** Piso das estradas, de 1 a 4, e o chão ocupado por enfeites. */
  setRoads: StreetFurnitureEntity['sync'];
  setGrassDensity: VegetationEntity['setGrassDensity'];
  clearGrass: VegetationEntity['clearGrass'];
}

export function createVillageScene(): VillageScene {
  const boat = createFishingBoat();
  const festivalBoat = createFestivalBoat();
  const water = createWater();
  const seaSpots = createSeaSpots(water.setLook);
  const fishing = createFishingStage(seaSpots.lift, seaSpots.deck);
  const sky = createSky();
  const lots = createLots();
  const decorations = createDecorations();
  const places = createPlaces();
  const residents = createResidents();
  const garden = createGarden();
  const vegetation = createVegetation();
  const terrain = createTerrain();
  const wilds = createWilds();
  const furniture = createStreetFurniture();
  const entities: Entity[] = [
    terrain,
    water,
    vegetation,
    wilds,
    furniture,
    placed(createCabin(), LAYOUT.cabin),
    placed(createStall(), LAYOUT.stall),
    createDock(),
    boat,
    festivalBoat,
    seaSpots,
    sky,
    fishing,
    lots,
    decorations,
    places,
    residents,
    placed(garden, LAYOUT.garden),
    createJumpingFish(),
    createRowboat(),
    createLighthouse(),
    createSeagulls(),
    ...createProps(),
  ];
  const root = new Group();
  root.rotation.y = CAMERA.azimuth;
  // Em um mar distante, a ilha inteira some de uma vez: nem tudo nela é descartado pela câmera.
  const abroad: Entity[] = [water, seaSpots, sky, fishing];
  const home = new Group();
  home.name = 'home';
  home.add(...entities.filter((e) => !abroad.includes(e)).map((e) => e.object));
  root.add(home, ...abroad.map((e) => e.object));
  return {
    boat,
    festivalBoat,
    seaSpots: {
      ...seaSpots,
      show(id) {
        seaSpots.show(id);
        home.visible = id === null;
      },
    },
    fishing,
    sky,
    water,
    lots,
    decorations,
    places,
    residents,
    garden,
    wilds: {
      ...wilds,
      sync(views) {
        wilds.sync(views);
        vegetation.setAreas(views);
      },
    },
    setOpenAreas(ids) {
      terrain.setOpenAreas(ids);
      lots.setOpenAreas(ids);
      residents.setOpenAreas(ids);
    },
    setRoads(level, taken) {
      terrain.setRoads(level);
      residents.setRoads(level);
      furniture.sync(level, taken);
    },
    setGrassDensity: vegetation.setGrassDensity,
    clearGrass: vegetation.clearGrass,
    object: root,
    update: (dt, time) => {
      for (const entity of entities) entity.update?.(dt, time);
    },
  };
}
