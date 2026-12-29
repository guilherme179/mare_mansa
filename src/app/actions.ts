/** Ações de jogo disparadas pela interface. Com backend, viram chamadas à API. */
import type { SaveData } from '../../shared/save';
import type { Store } from '../core/Store';
import { collectExpedition, startExpedition } from '../gameplay/expedition';
import { sellItem } from '../gameplay/market';

export function createActions(store: Store<SaveData>, now: () => number = Date.now) {
  return {
    sell(key: string, quantity: number) {
      const result = sellItem(store.get(), key, quantity);
      store.update(() => result.save);
      return result;
    },
    startExpedition(durationId: string) {
      const seed = Math.floor(Math.random() * 2 ** 31);
      store.update((save) => startExpedition(save, durationId, now(), seed));
    },
    collectExpedition() {
      const result = collectExpedition(store.get(), now());
      store.update(() => result.save);
      return result;
    },
  };
}

export type GameActions = ReturnType<typeof createActions>;
