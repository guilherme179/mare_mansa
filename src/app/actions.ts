/** Ações de jogo disparadas pela interface: tudo passa pelas regras de `gameplay/perform.ts`. */
import type { SaveData } from '../../shared/save';
import { now as clock } from '../core/clock';
import type { Store } from '../core/Store';
import { isStorageFull } from '../gameplay/construction';
import { perform, type Action, type RuleArgs, type RuleName, type RuleResult } from '../gameplay/perform';

export type Dispatch = <N extends RuleName>(name: N, ...args: RuleArgs<N>) => RuleResult<N>;

/** `record` recebe só o que mudou alguma coisa: é o que o servidor precisa repetir. */
export function createDispatch(store: Store<SaveData>, now: () => number = clock, record: (action: Action) => void = () => {}): Dispatch {
  return (name, ...args) => {
    const at = now();
    const before = store.get();
    const result = perform(before, name, args, at);
    if (result.save !== before) {
      record({ name, args, at });
      store.update(() => result.save);
    }
    return result;
  };
}

export function createActions(store: Store<SaveData>, dispatch: Dispatch = createDispatch(store), now: () => number = clock) {
  const act = <N extends RuleName>(name: N) => (...args: RuleArgs<N>): RuleResult<N> => dispatch(name, ...args);
  return {
    isStorageFull: () => isStorageFull(store.get(), now()),
    harvest: (index?: number) => dispatch('harvest', index),
    sell: act('sell'),
    startExpedition: act('startExpedition'),
    collectExpedition: act('collectExpedition'),
    build: act('build'),
    clearArea: act('clearArea'),
    improveRoads: act('improveRoads'),
    collectHoney: act('collectHoney'),
    renovate: act('renovate'),
    produce: act('produce'),
    collectProduction: act('collectProduction'),
    collectIncome: act('collectIncome'),
    deliver: act('deliver'),
    dismiss: act('dismiss'),
    buyUpgrade: act('buyUpgrade'),
    claimGoal: act('claimGoal'),
    chat: act('chat'),
    gift: act('gift'),
    contribute: act('contribute'),
    buyChart: act('buyChart'),
    chooseSea: act('chooseSea'),
    buyBait: act('buyBait'),
    selectBait: act('selectBait'),
    sellDish: act('sellDish'),
    plant: act('plant'),
    buyPlot: act('buyPlot'),
    cook: act('cook'),
    serve: act('serve'),
    buyStove: act('buyStove'),
    sellFromPantry: act('sellFromPantry'),
    startTutorial: act('startTutorial'),
    finishTutorial: act('finishTutorial'),
    refreshOrders: act('refresh'),
  };
}

export type GameActions = ReturnType<typeof createActions>;
