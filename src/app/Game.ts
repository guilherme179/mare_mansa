import type { SaveData } from '../../shared/save';
import { CAMERA } from '../config/camera';
import { INITIAL_SAVE, SAVE_KEY } from '../config/game';
import { Store } from '../core/Store';
import { remainingMs } from '../gameplay/expedition';
import { SceneRenderer } from '../render/SceneRenderer';
import { createVillageScene } from '../scenes/VillageScene';
import { LocalStorageSaveRepository } from '../services/LocalStorageSaveRepository';
import type { SaveRepository } from '../services/SaveRepository';
import { mountHud } from '../ui/Hud';
import { createActions } from './actions';
import { FishingController } from './FishingController';

/** Raiz de composição: o único lugar que conhece renderização, UI, gameplay e serviços juntos. */
export async function startGame(
  canvas: HTMLCanvasElement,
  hud: HTMLElement,
  saves: SaveRepository = new LocalStorageSaveRepository(SAVE_KEY),
): Promise<{ renderer: SceneRenderer; store: Store<SaveData>; fishing: FishingController }> {
  const store = new Store<SaveData>((await saves.load()) ?? structuredClone(INITIAL_SAVE));
  const renderer = new SceneRenderer(canvas);
  const village = createVillageScene();
  renderer.add(village);

  const fishing = new FishingController(store, village.bobber, renderer.controls);
  renderer.onFrame((dt) => fishing.update(dt));

  // O barco está fora enquanto a expedição não termina.
  let firstSync = true;
  const syncBoat = (): void => {
    village.boat.setAway(remainingMs(store.get(), Date.now()) > 0, firstSync);
    firstSync = false;
  };
  store.subscribe(syncBoat);
  window.setInterval(syncBoat, 500);

  const step = CAMERA.zoom.buttonStep;
  mountHud(hud, store, fishing, createActions(store), {
    zoomIn: () => renderer.controls.zoomBy(step),
    zoomOut: () => renderer.controls.zoomBy(1 / step),
    resetCamera: () => renderer.controls.reset(),
  });
  store.subscribe((save) => void saves.save(save));
  renderer.start();
  return { renderer, store, fishing };
}
