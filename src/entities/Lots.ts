import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  type Object3D,
} from 'three';
import { PALETTE } from '../config/palette';
import { LAYOUT } from '../config/world';
import type { BuildingId } from '../data/buildings';
import type { Vec3 } from '../render/ShapeBuilder';
import { terrainHeight } from '../world/terrain';
import { createBuildingModel, createConstructionSite, createLotSign } from './buildingModels';
import type { Entity } from './Entity';

/** Boca da chaminé de quem solta fumaça trabalhando. */
const CHIMNEYS: Partial<Record<BuildingId, Vec3>> = {
  smokehouse: [0.7, 3.7, -0.3],
  kitchen: [1.85, 2.8, -0.15],
};

export interface LotView {
  lotId: string;
  buildingId: BuildingId | null;
  status: 'empty' | 'building' | 'idle' | 'working' | 'ready';
}

export interface LotsEntity extends Entity {
  sync(views: LotView[]): void;
  /** Destaca os terrenos livres durante o posicionamento. */
  setPlacing(placing: boolean): void;
  /** Volumes invisíveis para clique; `userData.lotId` identifica o terreno. */
  readonly pickables: Object3D[];
}

export function createLots(): LotsEntity {
  const group = new Group();
  const hidden = new MeshBasicMaterial({ visible: false });
  const lots = LAYOUT.lots.map((lot) => {
    const root = new Group();
    root.position.set(lot.u, terrainHeight(lot.u, lot.v), lot.v);
    root.rotation.y = lot.rotation;

    const hit = new Mesh(new BoxGeometry(3.4, 2.6, 2.8), hidden);
    hit.position.y = 1.3;
    hit.userData.lotId = lot.id;

    const marker = new Mesh(
      new RingGeometry(1.45, 1.8, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ color: PALETTE.white, transparent: true, depthWrite: false }),
    );
    marker.position.y = 0.12;
    marker.visible = false;

    const bubble = new Mesh(
      new SphereGeometry(0.34, 16, 12),
      new MeshStandardMaterial({ color: PALETTE.yellow, emissive: PALETTE.yellow, emissiveIntensity: 0.5 }),
    );
    bubble.visible = false;

    const puffs = Array.from({ length: 4 }, () => {
      const puff = new Mesh(new SphereGeometry(0.2, 10, 8), new MeshStandardMaterial({ color: PALETTE.white, transparent: true, depthWrite: false }));
      puff.visible = false;
      root.add(puff);
      return puff;
    });

    const content = new Group();
    root.add(content, hit, marker, bubble);
    group.add(root);
    return { id: lot.id, content, hit, marker, bubble, puffs, shown: '', status: 'empty' as LotView['status'], buildingId: null as BuildingId | null };
  });

  let placing = false;
  return {
    object: group,
    pickables: lots.map((l) => l.hit),
    sync(views) {
      for (const lot of lots) {
        const view = views.find((v) => v.lotId === lot.id);
        lot.status = view?.status ?? 'empty';
        lot.buildingId = view?.buildingId ?? null;
        const shape = lot.status === 'empty' ? 'sign' : lot.status === 'building' ? 'site' : lot.buildingId!;
        if (shape === lot.shown) continue;
        for (const child of lot.content.children) (child as Mesh).geometry.dispose();
        lot.content.clear();
        lot.content.add(shape === 'sign' ? createLotSign() : shape === 'site' ? createConstructionSite() : createBuildingModel(shape as BuildingId));
        lot.shown = shape;
      }
    },
    setPlacing(value) {
      placing = value;
    },
    update: (_dt, time) => {
      for (const lot of lots) {
        lot.marker.visible = placing && lot.status === 'empty';
        lot.marker.material.opacity = 0.65 + Math.sin(time * 4) * 0.3;
        lot.bubble.visible = lot.status === 'ready';
        lot.bubble.position.y = 4 + Math.sin(time * 3) * 0.18;
        const chimney = lot.status === 'working' && lot.buildingId ? CHIMNEYS[lot.buildingId] : undefined;
        lot.puffs.forEach((puff, i) => {
          puff.visible = !!chimney;
          if (!chimney) return;
          const t = (time * 0.2 + i / lot.puffs.length) % 1;
          puff.position.set(chimney[0] + t * 0.7, chimney[1] + t * 1.8, chimney[2]);
          puff.scale.setScalar(0.5 + t);
          puff.material.opacity = 0.7 * Math.sin(Math.PI * t);
        });
      }
    },
  };
}
