/** Ações de jogo disparadas pela interface. Com backend, viram chamadas à API. */
import type { SaveData } from '../../shared/save';
import type { Store } from '../core/Store';
import { collectHoney } from '../gameplay/apiary';
import { availableLots, clearArea } from '../gameplay/areas';
import { build, isStorageFull } from '../gameplay/construction';
import { collectExpedition, startExpedition } from '../gameplay/expedition';
import { contribute, ensureFestival } from '../gameplay/festivals';
import { chat, giveGift } from '../gameplay/friendship';
import { claimGoal } from '../gameplay/goals';
import { buyPlot, harvest, plant } from '../gameplay/garden';
import { buyStove, cook, serve } from '../gameplay/kitchen';
import { sellItem } from '../gameplay/market';
import { sellFromPantry } from '../gameplay/pantry';
import { buyUpgrade } from '../gameplay/upgrades';
import { deliverOrder, dismissOrder, ensureOrders } from '../gameplay/orders';
import { collectIncome } from '../gameplay/income';
import { collectJob, startJob } from '../gameplay/production';
import { renovate } from '../gameplay/renovation';
import { sellToRestaurant } from '../gameplay/restaurant';
import { finishTutorial, startTutorial } from '../gameplay/tutorial';
import { buyChart, chooseSea } from '../gameplay/seas';
import { buyBait, selectBait } from '../gameplay/shop';

export function createActions(store: Store<SaveData>, now: () => number = Date.now) {
  /** Aplica uma regra que devolve `{ save, ... }` e repassa o resto. */
  const apply = <T extends { save: SaveData }>(result: T): T => {
    store.update(() => result.save);
    return result;
  };
  return {
    sell: (key: string, quantity: number) => apply(sellItem(store.get(), key, quantity)),
    startExpedition(durationId: string) {
      const seed = Math.floor(Math.random() * 2 ** 31);
      store.update((save) => startExpedition(save, durationId, now(), seed));
    },
    collectExpedition: () => apply(collectExpedition(store.get(), now())),
    isStorageFull: () => isStorageFull(store.get(), now()),
    build: (buildingId: string, lotId: string) => apply(build(store.get(), buildingId, lotId, now(), availableLots(store.get(), now()).map((l) => l.id))),
    clearArea: (id: string) => apply(clearArea(store.get(), id, now())),
    collectHoney: (lotId: string) => apply(collectHoney(store.get(), lotId, now())),
    renovate(lotId: string) {
      store.update((save) => renovate(save, lotId, now()));
    },
    produce(lotId: string, key: string, quantity: number) {
      store.update((save) => startJob(save, lotId, key, quantity, now()));
    },
    collectProduction: (lotId: string) => apply(collectJob(store.get(), lotId, now())),
    collectIncome: (lotId: string) => apply(collectIncome(store.get(), lotId, now())),
    deliver: (orderId: number) => apply(deliverOrder(store.get(), orderId, now())),
    dismiss(orderId: number) {
      store.update((save) => dismissOrder(save, orderId, now()));
    },
    buyUpgrade(id: string) {
      store.update((save) => buyUpgrade(save, id));
    },
    claimGoal: (id: string) => apply(claimGoal(store.get(), id, now())),
    chat: (id: string) => apply(chat(store.get(), id, now())),
    gift: (id: string, key: string) => apply(giveGift(store.get(), id, key, now())),
    contribute: (id: string, index: number) => apply(contribute(store.get(), id, index, now())),
    buyChart: (id: string) => apply(buyChart(store.get(), id)),
    chooseSea(id: string) {
      store.update((save) => chooseSea(save, id));
    },
    buyBait(id: string) {
      store.update((save) => buyBait(save, id));
    },
    selectBait(id: string) {
      store.update((save) => selectBait(save, id || null));
    },
    sellDish: (key: string, quantity: number) => apply(sellToRestaurant(store.get(), key, quantity, now())),
    plant: (cropId: string, quantity: number) => apply(plant(store.get(), cropId, quantity, now())),
    harvest: (index?: number) => apply(harvest(store.get(), now(), index)),
    buyPlot() {
      store.update(buyPlot);
    },
    cook(dishId: string) {
      store.update((save) => cook(save, dishId, now()));
    },
    serve: () => apply(serve(store.get(), now())),
    buyStove() {
      store.update((save) => buyStove(save, now()));
    },
    sellFromPantry: (id: string, quantity: number) => apply(sellFromPantry(store.get(), id, quantity)),
    startTutorial() {
      store.update(startTutorial);
    },
    finishTutorial() {
      store.update(finishTutorial);
    },
    refreshOrders() {
      store.update((save) => ensureFestival(ensureOrders(save, now()), now()));
    },
  };
}

export type GameActions = ReturnType<typeof createActions>;
