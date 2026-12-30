import { Group, InstancedMesh, Mesh } from 'three';
import { SEA_SPOTS, type FarSeaId } from '../config/seaSpots';
import { swellHeight, type WaterLook } from '../render/environment/Water';
import { waveHeight } from '../world/waves';
import { createAnchoredBoat } from './Boat';
import type { Entity } from './Entity';
import { deepSea } from './seas/deepSea';
import { openSea } from './seas/openSea';
import { reef } from './seas/reef';
import type { SeaBuilder, SeaScene } from './seas/seaParts';
import { tropicalIsle } from './seas/tropicalIsle';

export interface SeaSpotsEntity extends Entity {
  /** Mostra o cenário de um mar distante; null esconde todos. Só um é montado e desenhado por vez. */
  show(id: FarSeaId | null): void;
  /** Quanto a ondulação larga levanta a boia agora. */
  lift(time: number): number;
}

const BUILDERS: Record<FarSeaId, SeaBuilder> = { recife: reef, 'aguas-profundas': deepSea, 'mar-aberto': openSea, 'ilha-tropical': tropicalIsle };

/** Cenários de pesca longe da ilha: recife, águas profundas, mar aberto e Ilha do Sossego. `onShow` recebe a água do lugar. */
export function createSeaSpots(onShow: (look: WaterLook | null) => void = () => {}): SeaSpotsEntity {
  const group = new Group();
  group.name = 'sea-spots';
  group.visible = false;
  let mounted: { id: FarSeaId; scene: SeaScene; boat: Entity } | null = null;
  let now = 0;

  const mount = (id: FarSeaId): SeaScene => {
    if (mounted?.id === id) return mounted.scene;
    // Só as formas são do cenário; os materiais servem a todos.
    group.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
      if (o instanceof InstancedMesh) o.dispose();
    });
    const spot = SEA_SPOTS[id];
    const scene = BUILDERS[id](spot);
    const { swell } = scene.water;
    const { u, v, rotation } = spot.boat;
    const boat = createAnchoredBoat(u, v, rotation, swell && ((x, z, time) => waveHeight(x, z, time) + swellHeight(swell, x, z, time)));
    group.clear().add(scene.object, boat.object);
    mounted = { id, scene, boat };
    return scene;
  };
  const update = (dt: number): void => {
    mounted?.scene.update(now);
    mounted?.boat.update?.(dt, now);
  };

  return {
    object: group,
    show(id) {
      group.visible = id !== null;
      onShow(id && mount(id).water);
      if (id) update(0);
    },
    lift(time) {
      const swell = group.visible && mounted?.scene.water.swell;
      if (!swell) return 0;
      return swellHeight(swell, ...SEA_SPOTS[mounted!.id].fishing.bobber, time);
    },
    update(dt, time) {
      now = time;
      if (group.visible) update(dt);
    },
  };
}
