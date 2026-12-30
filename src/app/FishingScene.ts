import { CAMERA } from '../config/camera';
import { SEA_SPOTS, SKIES, isFarSea, spotOf } from '../config/seaSpots';
import { PALETTE } from '../config/palette';
import type { RegionId } from '../data/fish';
import { seaById } from '../gameplay/seas';
import type { SceneRenderer } from '../render/SceneRenderer';
import type { VillageScene } from '../scenes/VillageScene';
import type { Voyage } from '../ui/Voyage';
import { waveHeight } from '../world/waves';

/** O que a pesca pede à cena: chegar a um lugar, ir embora e apressar o caminho. */
export interface FishingScene {
  enter(region: RegionId, ready: () => void): void;
  leave(): void;
  /** Quem já viu a viagem toca e chega logo. */
  skip(): void;
}

/** Segundos do barco chegando ao lugar, antes de a câmera descer. */
const ARRIVAL = 1.7;
/** A câmera começa a descer com o barco ainda freando: os dois movimentos viram um só. */
const OVERLAP = 0.45;

/** Leva a câmera da vila até os olhos de quem pesca, navegando quando o mar é longe. */
export function createFishingScene(renderer: SceneRenderer, village: VillageScene, voyage: Voyage, still: () => boolean): FishingScene {
  const { eye, controls } = renderer;
  /** Onde a cena está; o cais e a vila são o mesmo lugar. */
  let place: RegionId = 'costa-rasa';
  let ready: (() => void) | null = null;
  let arriving = 0;

  const dive = (): void => {
    const sky = SKIES[place];
    const spot = spotOf(place);
    village.sky.show(sky, spot.eye[0], spot.eye[2]);
    if (isFarSea(place)) {
      const { u, v } = SEA_SPOTS[place].boat;
      eye.lift = (time) => (waveHeight(u, v, time) + village.seaSpots.lift(u, v, time)) * 0.8;
    } else {
      eye.lift = () => 0;
      // A sombra e a volta da câmera partem de perto do cais.
      const { u, v, zoom } = CAMERA.dockView;
      controls.focus(u, v, zoom);
    }
    eye.enter(spot, still());
  };

  const show = (region: RegionId): void => {
    place = region;
    eye.leave(true);
    const far = isFarSea(region) ? region : null;
    village.seaSpots.show(far);
    village.fishing.setPlace(region, far ? village.seaSpots.waterColor() : PALETTE.water.deep);
    if (!far) return controls.leave();
    const { u, v, zoom } = SEA_SPOTS[far].view;
    controls.jump(u, v, zoom);
  };
  village.fishing.setPlace(place, PALETTE.water.deep);

  renderer.onFrame((dt) => {
    if (arriving > 0 && (arriving -= dt) <= 0) dive();
    if (!eye.active) village.sky.show(null);
    const { eye: at } = spotOf(place);
    village.water.setEye(at[0], at[2], SKIES[place].haze, eye.active ? eye.blend : 0);
    if (ready && eye.blend > 0.96) {
      const done = ready;
      ready = null;
      done();
    }
  });

  return {
    enter(region, done) {
      ready = done;
      if (region === place) return dive();
      voyage.sail({
        from: place,
        to: region,
        label: seaById(region)!.name,
        cover: () => show(region),
        arrive: () => {
          // Se a pessoa desistiu no caminho, já há outra viagem levando de volta.
          if (place !== region || !ready) return;
          arriving = still() || !isFarSea(region) ? 0.01 : ARRIVAL - OVERLAP;
          if (isFarSea(region)) village.seaSpots.arrive(still() ? 0.001 : ARRIVAL);
        },
      });
    },
    leave() {
      ready = null;
      arriving = 0;
      if (place === 'costa-rasa' && !voyage.sailing) {
        eye.leave(still());
        controls.reset();
        return;
      }
      voyage.sail({ from: place, to: 'costa-rasa', label: 'a vila', cover: () => show('costa-rasa'), arrive: () => {} });
    },
    skip() {
      if (voyage.sailing) return voyage.skip();
      village.seaSpots.arrive(0.001);
      if (arriving > 0) {
        arriving = 0;
        dive();
      }
      eye.enter(spotOf(place), true);
    },
  };
}
