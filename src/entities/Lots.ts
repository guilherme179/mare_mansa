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
import type { AreaId } from '../config/areas';
import { PALETTE } from '../config/palette';
import { LAYOUT } from '../config/world';
import type { BuildingId } from '../data/buildings';
import { ShapeBuilder, type Vec3 } from '../render/ShapeBuilder';
import { terrainHeight } from '../world/terrain';
import { createBuildingModel, createConstructionSite, createLotSign } from './buildingModels';
import { ball } from './buildingParts';
import type { Entity } from './Entity';

/** Boca da chaminé de quem solta fumaça trabalhando. */
const CHIMNEYS: Partial<Record<BuildingId, readonly Vec3[]>> = {
  smokehouse: [[0.7, 3.7, -0.3], [-0.6, 4.2, -0.3], [-0.6, 5.25, -0.3], [1.72, 4.7, 0]],
  kitchen: [[1.85, 2.8, -0.15], [1.85, 2.8, -0.15], [1.85, 3.9, -0.15], [1.85, 3.9, -0.15]],
};

/** Volume de clique do nível 1; os níveis altos só o esticam para cima. */
const HIT: Vec3 = [3.4, 2.6, 2.8];
/** Enfeites do telhado ficam fora do clique, para não cobrir o vizinho de trás. */
const HIT_MARGIN = 1.45;
const HOP_SECONDS = 0.8;

/** Bolinhas em roda, que se abrem quando a construção sobe de nível. */
function createConfetti() {
  const b = new ShapeBuilder();
  const colors = [PALETTE.yellow, PALETTE.pink, PALETTE.white, PALETTE.teal];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ball(b, 0.11, colors[i % 4]!, { at: [Math.cos(a) * 1.6, (i % 3) * 0.35, Math.sin(a) * 1.6] });
  }
  const mesh = b.build('confetti');
  mesh.visible = mesh.castShadow = mesh.receiveShadow = false;
  return mesh;
}

export interface LotView {
  lotId: string;
  buildingId: BuildingId | null;
  status: 'empty' | 'building' | 'idle' | 'working' | 'ready';
  /** De 1 a `MAX_BUILDING_LEVEL`. */
  level: number;
  /** Em reforma: continua funcionando, com andaime em volta. */
  renovating: boolean;
}

export interface LotsEntity extends Entity {
  sync(views: LotView[]): void;
  /** Terrenos de uma área fechada não aparecem nem podem ser tocados. */
  setOpenAreas(ids: readonly AreaId[]): void;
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

    const hit = new Mesh(new BoxGeometry(...HIT), hidden);
    hit.position.y = HIT[1] / 2;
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
    return {
      id: lot.id, area: lot.area, root, content, hit, marker, bubble, puffs, shown: '', bubbleY: 4, hop: HOP_SECONDS,
      status: 'empty' as LotView['status'], buildingId: null as BuildingId | null, level: 1,
    };
  });
  type Lot = (typeof lots)[number];

  const confetti = createConfetti();
  group.add(confetti);

  /** Bolinha amarela e volume de clique acompanham a altura do que está no terreno. */
  const fit = (lot: Lot, mesh: Mesh): void => {
    mesh.geometry.computeBoundingBox();
    const top = mesh.geometry.boundingBox!.max.y;
    const height = Math.max(HIT[1], top - HIT_MARGIN);
    lot.hit.scale.y = height / HIT[1];
    lot.hit.position.y = height / 2;
    lot.bubbleY = Math.max(4, top + 0.7);
  };

  /** Pulinho de comemoração: sobe, desce e assenta. */
  const animateHop = (lot: Lot, dt: number): void => {
    if (lot.hop >= HOP_SECONDS) return;
    lot.hop = Math.min(HOP_SECONDS, lot.hop + dt);
    const t = lot.hop / HOP_SECONDS;
    const stretch = Math.sin(t * Math.PI * 3) * (1 - t) * 0.09;
    lot.content.position.y = Math.max(0, Math.sin(t * Math.PI * 1.5)) * (1 - t) * 0.6;
    lot.content.scale.set(1 - stretch / 2, 1 + stretch, 1 - stretch / 2);
    confetti.visible = t < 1;
    confetti.position.copy(lot.content.parent!.position);
    confetti.position.y += 0.6 + t * 2.6;
    confetti.rotation.y = t * 1.2;
    confetti.scale.setScalar(Math.sin(Math.sqrt(t) * Math.PI) * 1.4 + 0.01);
  };

  const setOpenAreas = (ids: readonly AreaId[]): void => {
    for (const { area, root, hit } of lots) {
      root.visible = !area || ids.includes(area);
      if (root.visible) hit.layers.enable(0);
      else hit.layers.disable(0);
    }
  };
  setOpenAreas([]);

  let placing = false;
  return {
    object: group,
    pickables: lots.map((l) => l.hit),
    setOpenAreas,
    sync(views) {
      for (const lot of lots) {
        const view = views.find((v) => v.lotId === lot.id);
        const status = view?.status ?? 'empty';
        const buildingId = view?.buildingId ?? null;
        const level = view?.level ?? 1;
        const built = status !== 'empty' && status !== 'building';
        const shape = status === 'empty' ? 'sign' : status === 'building' ? 'site' : `${buildingId} ${level}${view!.renovating ? ' obra' : ''}`;
        const before = { shown: lot.shown, buildingId: lot.buildingId, level: lot.level };
        Object.assign(lot, { status, buildingId, level });
        if (shape === before.shown) continue;
        for (const child of lot.content.children) (child as Mesh).geometry.dispose();
        lot.content.clear();
        const mesh = built ? createBuildingModel(buildingId!, level, view!.renovating) : status === 'building' ? createConstructionSite() : createLotSign();
        lot.content.add(mesh);
        lot.shown = shape;
        fit(lot, mesh);
        // Na primeira vez a vila só aparece pronta, sem festa.
        if (before.shown && built && buildingId === before.buildingId && level > before.level) lot.hop = 0;
      }
    },
    setPlacing(value) {
      placing = value;
    },
    update: (dt, time) => {
      for (const lot of lots) {
        animateHop(lot, dt);
        lot.marker.visible = placing && lot.status === 'empty';
        lot.marker.material.opacity = 0.65 + Math.sin(time * 4) * 0.3;
        lot.bubble.visible = lot.status === 'ready';
        lot.bubble.position.y = lot.bubbleY + Math.sin(time * 3) * 0.18;
        const chimney = lot.status === 'working' && lot.buildingId ? CHIMNEYS[lot.buildingId]?.[lot.level - 1] : undefined;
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
