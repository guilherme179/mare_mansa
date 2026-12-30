import { BufferAttribute, BufferGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, type Object3D } from 'three';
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
  /** Quanto a ondulação larga levanta a água em um ponto. */
  lift(u: number, v: number, time: number): number;
  /** Cor da água funda do lugar em cena. */
  waterColor(): number;
  /** O barco chega deslizando pela proa, em vez de já estar parado. */
  arrive(seconds: number): void;
  /** O barco em cena; null quando se está em casa. */
  deck(): Object3D | null;
}

const BUILDERS: Record<FarSeaId, SeaBuilder> = { recife: reef, 'aguas-profundas': deepSea, 'mar-aberto': openSea, 'ilha-tropical': tropicalIsle };

/** De quantos metros o barco vem chegando. */
const ARRIVAL = 13;

/** Duas faixas de espuma abrindo atrás do barco. */
function createWake(): Mesh {
  const g = new BufferGeometry();
  const side = (x: number): number[] => [x * 0.3, 0, 2.1, x * 1.35, 0, 0.6, x * 0.5, 0, -2.2, x * 1.35, 0, 0.6, x * 2.7, 0, -6.5, x * 0.5, 0, -2.2];
  g.setAttribute('position', new BufferAttribute(new Float32Array([...side(1), ...side(-1)]), 3));
  const wake = new Mesh(g, new MeshBasicMaterial({ color: 0xf4fffb, transparent: true, depthWrite: false, side: 2 }));
  wake.name = 'wake';
  wake.renderOrder = 1;
  wake.visible = false;
  return wake;
}

/** Cenários de pesca longe da ilha: recife, águas profundas, mar aberto e Ilha do Sossego. `onShow` recebe a água do lugar. */
export function createSeaSpots(onShow: (look: WaterLook | null) => void = () => {}): SeaSpotsEntity {
  const group = new Group();
  group.name = 'sea-spots';
  group.visible = false;
  const wake = createWake();
  let mounted: { id: FarSeaId; scene: SeaScene; boat: Entity } | null = null;
  let now = 0;
  let arrival = { left: 0, seconds: 1 };

  const mount = (id: FarSeaId): SeaScene => {
    if (mounted?.id === id) return mounted.scene;
    // Só as formas são do cenário; os materiais servem a todos, e a esteira também.
    group.remove(wake);
    group.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
      if (o instanceof InstancedMesh) o.dispose();
    });
    const spot = SEA_SPOTS[id];
    const scene = BUILDERS[id](spot);
    const { swell } = scene.water;
    const { u, v, rotation } = spot.boat;
    const boat = createAnchoredBoat(u, v, rotation, swell && ((x, z, time) => waveHeight(x, z, time) + swellHeight(swell, x, z, time)));
    group.clear().add(scene.object, boat.object, wake);
    mounted = { id, scene, boat };
    return scene;
  };
  const update = (dt: number): void => {
    if (!mounted) return;
    mounted.scene.update(now);
    const { boat, id } = mounted;
    const { u, v, rotation } = SEA_SPOTS[id].boat;
    arrival.left = Math.max(0, arrival.left - dt);
    // Freia aos poucos até parar no lugar da pesca.
    const behind = ARRIVAL * (arrival.left / arrival.seconds) ** 2;
    boat.object.position.x = u - Math.sin(rotation) * behind;
    boat.object.position.z = v - Math.cos(rotation) * behind;
    boat.update?.(dt, now);
    wake.visible = behind > 0.05;
    wake.position.set(boat.object.position.x, 0.12, boat.object.position.z);
    wake.rotation.y = rotation;
    wake.scale.set(1, 1, 0.3 + Math.min(1, behind / 5));
    (wake.material as MeshBasicMaterial).opacity = Math.min(0.75, behind / 5);
  };

  return {
    object: group,
    show(id) {
      group.visible = id !== null;
      onShow(id && mount(id).water);
      if (id) update(0);
    },
    deck: () => (group.visible && mounted ? mounted.boat.object : null),
    waterColor: () => mounted!.scene.water.deep,
    arrive(seconds) {
      arrival = { left: seconds, seconds };
    },
    lift(u, v, time) {
      const swell = group.visible && mounted?.scene.water.swell;
      if (!swell) return 0;
      return swellHeight(swell, u, v, time);
    },
    update(dt, time) {
      now = time;
      if (group.visible) update(dt);
    },
  };
}
