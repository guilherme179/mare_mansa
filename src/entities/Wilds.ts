import { BoxGeometry, Group, Mesh, MeshBasicMaterial, type Object3D } from 'three';
import { AREAS, type AreaId } from '../config/areas';
import { terrainHeight } from '../world/terrain';
import { createLotSign } from './buildingModels';
import type { Entity } from './Entity';

export interface AreaView {
  id: AreaId;
  /** Quanto do mato já saiu, de 0 a 1. Só passa de 0 depois de paga. */
  cleared: number;
  open: boolean;
}

export interface WildsEntity extends Entity {
  /** Chamado duas vezes por segundo: só mexe na cena quando algo muda. */
  sync(views: readonly AreaView[]): void;
  /** Volumes invisíveis para clique; `userData.areaId` identifica a área. Somem quando ela abre. */
  readonly pickables: Object3D[];
}

/** Áreas novas da ilha: a mata fechada com a placa e, depois de aberta, o cenário de cada uma. */
export function createWilds(): WildsEntity {
  // PROVISÓRIO: só a placa, até a mata e os cenários chegarem.
  const group = new Group();
  const hidden = new MeshBasicMaterial({ visible: false });
  const signs = AREAS.map(({ id, sign }) => {
    const root = new Group();
    root.position.set(sign.u, terrainHeight(sign.u, sign.v), sign.v);
    root.rotation.y = sign.rotation;
    const hit = new Mesh(new BoxGeometry(2, 2.4, 1.6), hidden);
    hit.position.y = 1.2;
    hit.userData.areaId = id;
    root.add(createLotSign(), hit);
    group.add(root);
    return { id, root, hit };
  });
  return {
    object: group,
    pickables: signs.map((s) => s.hit),
    sync(views) {
      for (const { id, root, hit } of signs) {
        const open = !!views.find((v) => v.id === id)?.open;
        root.visible = !open;
        if (open) hit.layers.disable(0);
        else hit.layers.enable(0);
      }
    },
  };
}
