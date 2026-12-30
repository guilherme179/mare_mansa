import type { SaveData } from '../../shared/save';
import { Sound } from '../audio/Sound';
import { CAMERA } from '../config/camera';
import { DOCK_SPOT, isFarSea, SEA_SPOTS } from '../config/seaSpots';
import { INITIAL_SAVE, SAVE_KEY, TUTORIAL } from '../config/game';
import { QUALITY } from '../config/render';
import { now as clock } from '../core/clock';
import { Store } from '../core/Store';
import { AREAS } from '../config/areas';
import { areaById, clearing, freeLots, isAreaOpen, openAreas } from '../gameplay/areas';
import { feetOf } from '../gameplay/decorating';
import { remainingMs } from '../gameplay/expedition';
import { festivalNow } from '../gameplay/calendar';
import { canDeliver } from '../gameplay/orders';
import { QualityMonitor, type QualityLevel } from '../render/quality';
import { SceneRenderer } from '../render/SceneRenderer';
import { createVillageScene } from '../scenes/VillageScene';
import { rememberQuality, startingQuality } from '../services/deviceQuality';
import { LocalStorageSaveRepository } from '../services/LocalStorageSaveRepository';
import type { SaveRepository } from '../services/SaveRepository';
import { mountCurtain } from '../ui/Curtain';
import { mountHud } from '../ui/Hud';
import { createActions, createDispatch } from './actions';
import { DecoratingController } from './DecoratingController';
import { FishingController } from './FishingController';
import { lotViews } from './lotViews';
import { plotViews } from './plotViews';
import { bindSaveSounds, fishingSounds } from './soundEvents';

const newSeed = (): number => 1 + Math.floor(Math.random() * (2 ** 31 - 2));

/** Raiz de composição: o único lugar que conhece renderização, UI, gameplay e serviços juntos. */
export async function startGame(
  canvas: HTMLCanvasElement,
  hud: HTMLElement,
  saves: SaveRepository = new LocalStorageSaveRepository(SAVE_KEY),
  forcedQuality?: QualityLevel,
): Promise<{
  renderer: SceneRenderer;
  store: Store<SaveData>;
  fishing: FishingController;
  decorating: DecoratingController;
  village: ReturnType<typeof createVillageScene>;
  sound: Sound;
}> {
  const loaded = (await saves.load()) ?? structuredClone(INITIAL_SAVE);
  const store = new Store<SaveData>(loaded.seed ? loaded : { ...loaded, seed: newSeed() });
  const quality = forcedQuality ?? startingQuality();
  const renderer = new SceneRenderer(canvas, quality);
  const village = createVillageScene();
  renderer.add(village);
  village.setGrassDensity(QUALITY[quality].grass);
  if (!forcedQuality) {
    const monitor = new QualityMonitor(quality);
    renderer.onFrame((_dt, realDt) => {
      const lower = monitor.frame(realDt);
      if (!lower) return;
      renderer.setQuality(lower);
      village.setGrassDensity(QUALITY[lower].grass);
      rememberQuality(lower);
    });
  }

  const sound = new Sound();
  const curtain = mountCurtain(hud.parentElement ?? document.body);
  const dispatch = createDispatch(store);
  const actions = createActions(store, dispatch);
  const fishing = new FishingController(store, dispatch, village.bobber, renderer.controls, Math.random, fishingSounds(sound), (region) =>
    curtain(() => {
      const far = region && isFarSea(region) ? region : null;
      village.seaSpots.show(far);
      village.bobber.setSpot(far ? SEA_SPOTS[far].fishing : DOCK_SPOT);
      if (far) {
        const { u, v, zoom } = SEA_SPOTS[far].view;
        renderer.controls.jump(u, v, zoom);
      } else {
        renderer.controls.reset();
        renderer.controls.settle();
      }
    }),
  );
  bindSaveSounds(store, sound);
  renderer.onFrame((dt) => fishing.update(dt));

  const decorating = new DecoratingController(store, dispatch, village.decorations, renderer);

  // Cena e pedidos acompanham o save e a passagem do tempo (obras, produção, expedição).
  let firstSync = true;
  let decorated: SaveData['decorations'] = [];
  let opened = '';
  const sync = (): void => {
    const now = clock();
    village.boat.setAway(remainingMs(store.get(), now) > 0, firstSync);
    const save = store.get();
    // Durante o tutorial, um assunto por vez.
    village.festivalBoat.setFestival(save.tutorial === 'done' ? (festivalNow(now)?.festival.id ?? null) : null, firstSync);
    village.wilds.sync(AREAS.map(({ id }) => ({ id, cleared: clearing(save, id, now), open: isAreaOpen(save, id, now) })));
    const areas = openAreas(save, now);
    if (areas.join() !== opened) {
      village.setOpenAreas(areas);
      opened = areas.join();
    }
    village.lots.sync(lotViews(store.get(), now));
    village.garden.sync(plotViews(store.get(), now));
    const { decorations } = store.get();
    if (decorations !== decorated) {
      village.decorations.sync(decorations);
      village.clearGrass(decorations.flatMap((d) => feetOf(d.id, d)));
      decorated = decorations;
    }
    village.residents.setBuilt(store.get().buildings.filter((b) => now >= b.readyAt).map((b) => b.buildingId));
    village.residents.setAlerts(
      store.get().orders.filter((o) => canDeliver(store.get(), o, now)).map((o) => o.customerId),
    );
    village.residents.station(TUTORIAL.guide.resident, store.get().tutorial === 'done' ? null : TUTORIAL.guide.node);
    firstSync = false;
  };
  store.subscribe(sync);
  window.setInterval(() => {
    actions.refreshOrders();
    sync();
  }, 500);

  const step = CAMERA.zoom.buttonStep;
  const ui = mountHud(hud, store, fishing, decorating, actions, {
    toggleSound: (channel) => sound.toggle(channel),
    soundOn: (channel) => sound.isOn(channel),
    click: () => sound.play('click'),
    zoomIn: () => renderer.controls.zoomBy(step),
    zoomOut: () => renderer.controls.zoomBy(1 / step),
    resetCamera: () => renderer.controls.reset(),
    approachGarden() {
      const [a, b] = village.garden.pickables.map((p) => renderer.toScreen(p));
      if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) >= CAMERA.minPlotTap) return false;
      const { u, v, zoom } = CAMERA.gardenView;
      renderer.controls.focus(u, v, zoom);
      return true;
    },
    setPlacing(placing) {
      village.lots.setPlacing(placing);
      if (!placing) return;
      // Com a vila cheia, mostra a área onde ainda há lugar.
      const free = freeLots(store.get(), clock());
      const area = free.every((l) => l.area) ? AREAS.find((a) => a.id === free[0]?.area) : undefined;
      const { u, v, zoom } = area?.view ?? CAMERA.buildView;
      renderer.controls.focus(u, v, zoom);
    },
    showArea(id) {
      const area = areaById(id);
      if (area) renderer.controls.focus(area.view.u, area.view.v, area.view.zoom);
    },
  });
  renderer.controls.onTap = (px, py) => {
    if (decorating.state) return decorating.tap(px, py);
    // Gente primeiro: os moradores passam na frente das construções.
    const resident = renderer.pick(px, py, village.residents.pickables)?.userData.residentId as string | undefined;
    // Um segundo toque atravessa quem já está conversando e alcança o que está atrás.
    if (resident && village.residents.greet(resident)) return ui.tapResident(resident);
    if (renderer.pick(px, py, village.festivalBoat.pickables)) return ui.tapFestival();
    const plot = renderer.pick(px, py, village.garden.pickables)?.userData.plot as number | undefined;
    if (plot !== undefined) return ui.tapPlot(plot);
    // Entre prédios e enfeites, vale o que está na frente.
    const { placeId, lotId, decoration, areaId } = renderer.pick(px, py, [...village.places.pickables, ...village.lots.pickables, ...village.decorations.pickables, ...village.wilds.pickables])?.userData ?? {};
    if (placeId) ui.tapPlace(placeId as string);
    else if (lotId) ui.tapLot(lotId as string);
    else if (areaId) ui.tapArea(areaId as string);
    else if (decoration !== undefined) ui.tapDecoration(decoration as number);
  };
  actions.refreshOrders();
  store.subscribe((save) => void saves.save(save));
  renderer.start();
  return { renderer, store, fishing, decorating, village, sound };
}
