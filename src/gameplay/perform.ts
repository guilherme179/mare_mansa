/**
 * A porta única das mudanças do jogo: cada ação do jogador é uma regra com nome e argumentos simples.
 * O navegador aplica na hora; com conta, o servidor repete a mesma ação e é a versão dele que vale.
 */
import type { PlacedDecoration, SaveData } from '../../shared/save';
import { QUALITIES, type Quality } from '../config/fishing';
import { collectHoney } from './apiary';
import { availableLots, clearArea } from './areas';
import { build } from './construction';
import { moveDecoration, placeDecoration, returnDecoration, type Spot } from './decorating';
import { collectExpedition, startExpedition } from './expedition';
import { contribute, ensureFestival } from './festivals';
import { chat, giveGift } from './friendship';
import { buyPlot, harvest, plant } from './garden';
import { claimGoal } from './goals';
import { collectIncome } from './income';
import { buyStove, cook, serve } from './kitchen';
import { land, throwLine } from './line';
import { sellItem } from './market';
import { deliverOrder, dismissOrder, ensureOrders } from './orders';
import { sellFromPantry } from './pantry';
import { collectJob, startJob } from './production';
import { renovate } from './renovation';
import { sellToRestaurant } from './restaurant';
import { improveRoads } from './roads';
import { buyChart, chooseSea } from './seas';
import { buyBait, selectBait } from './shop';
import { finishTutorial, startTutorial } from './tutorial';
import { buyUpgrade } from './upgrades';

type Check<T> = (value: unknown) => value is T;
type Checks<A extends unknown[]> = { [K in keyof A]: Check<A[K]> };

const text: Check<string> = (v): v is string => typeof v === 'string' && v.length <= 60;
const count: Check<number> = (v): v is number => Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) <= 1e6;
const maybeCount: Check<number | undefined> = (v): v is number | undefined => v === undefined || count(v);
const quality: Check<Quality> = (v): v is Quality => typeof v === 'string' && Object.hasOwn(QUALITIES, v);
const spot: Check<Spot> = (v): v is Spot =>
  typeof v === 'object' && v !== null && (['u', 'v', 'rotation'] as const).every((k) => Number.isFinite((v as PlacedDecoration)[k]) && Math.abs((v as PlacedDecoration)[k]) < 1000);

interface Rule<A extends unknown[], R extends { save: SaveData }> {
  checks: Checks<A>;
  run: (save: SaveData, now: number, ...args: A) => R;
}
const rule = <A extends unknown[], R extends { save: SaveData }>(checks: Checks<A>, run: Rule<A, R>['run']): Rule<A, R> => ({ checks, run });
/** Regra que só devolve o save novo. */
const plain = <A extends unknown[]>(checks: Checks<A>, run: (save: SaveData, now: number, ...args: A) => SaveData): Rule<A, { save: SaveData }> =>
  rule(checks, (save, now, ...args) => ({ save: run(save, now, ...args) }));

export const RULES = {
  build: rule<[string, string], ReturnType<typeof build>>([text, text], (s, now, id, lot) => build(s, id, lot, now, availableLots(s, now).map((l) => l.id))),
  buyBait: plain<[string]>([text], (s, _now, id) => buyBait(s, id)),
  buyChart: rule<[string], ReturnType<typeof buyChart>>([text], (s, _now, id) => buyChart(s, id)),
  buyPlot: plain<[]>([], (s) => buyPlot(s)),
  buyStove: plain<[]>([], (s, now) => buyStove(s, now)),
  buyUpgrade: plain<[string]>([text], (s, _now, id) => buyUpgrade(s, id)),
  cast: plain<[]>([], (s, now) => throwLine(s, now)),
  chat: rule<[string], ReturnType<typeof chat>>([text], (s, now, id) => chat(s, id, now)),
  chooseSea: plain<[string]>([text], (s, _now, id) => chooseSea(s, id)),
  claimGoal: rule<[string], ReturnType<typeof claimGoal>>([text], (s, now, id) => claimGoal(s, id, now)),
  clearArea: rule<[string], ReturnType<typeof clearArea>>([text], (s, now, id) => clearArea(s, id, now)),
  collectExpedition: rule<[], ReturnType<typeof collectExpedition>>([], (s, now) => collectExpedition(s, now)),
  collectHoney: rule<[string], ReturnType<typeof collectHoney>>([text], (s, now, lot) => collectHoney(s, lot, now)),
  collectIncome: rule<[string], ReturnType<typeof collectIncome>>([text], (s, now, lot) => collectIncome(s, lot, now)),
  collectProduction: rule<[string], ReturnType<typeof collectJob>>([text], (s, now, lot) => collectJob(s, lot, now)),
  contribute: rule<[string, number], ReturnType<typeof contribute>>([text, count], (s, now, id, index) => contribute(s, id, index, now)),
  cook: plain<[string]>([text], (s, now, id) => cook(s, id, now)),
  deliver: rule<[number], ReturnType<typeof deliverOrder>>([count], (s, now, id) => deliverOrder(s, id, now)),
  dismiss: plain<[number]>([count], (s, now, id) => dismissOrder(s, id, now)),
  finishTutorial: plain<[]>([], (s) => finishTutorial(s)),
  gift: rule<[string, string], ReturnType<typeof giveGift>>([text, text], (s, now, id, key) => giveGift(s, id, key, now)),
  harvest: rule<[number | undefined], ReturnType<typeof harvest>>([maybeCount], (s, now, index) => harvest(s, now, index)),
  improveRoads: rule<[], ReturnType<typeof improveRoads>>([], (s, now) => improveRoads(s, now)),
  land: rule<[Quality], ReturnType<typeof land>>([quality], (s, now, q) => land(s, q, now)),
  moveDecoration: rule<[number, Spot], ReturnType<typeof moveDecoration>>([count, spot], (s, now, index, at) => moveDecoration(s, index, at, now)),
  placeDecoration: rule<[string, Spot], ReturnType<typeof placeDecoration>>([text, spot], (s, now, id, at) => placeDecoration(s, id, at, now)),
  plant: rule<[string, number], ReturnType<typeof plant>>([text, count], (s, now, id, n) => plant(s, id, n, now)),
  produce: plain<[string, string, number]>([text, text, count], (s, now, lot, key, n) => startJob(s, lot, key, n, now)),
  /** O que chega sozinho com o tempo: pedidos novos e a festa da época. */
  refresh: plain<[]>([], (s, now) => ensureFestival(ensureOrders(s, now), now)),
  renovate: plain<[string]>([text], (s, now, lot) => renovate(s, lot, now)),
  returnDecoration: rule<[number], ReturnType<typeof returnDecoration>>([count], (s, _now, index) => returnDecoration(s, index)),
  selectBait: plain<[string]>([text], (s, _now, id) => selectBait(s, id || null)),
  sell: rule<[string, number], ReturnType<typeof sellItem>>([text, count], (s, _now, key, n) => sellItem(s, key, n)),
  sellDish: rule<[string, number], ReturnType<typeof sellToRestaurant>>([text, count], (s, now, key, n) => sellToRestaurant(s, key, n, now)),
  sellFromPantry: rule<[string, number], ReturnType<typeof sellFromPantry>>([text, count], (s, _now, id, n) => sellFromPantry(s, id, n)),
  serve: rule<[], ReturnType<typeof serve>>([], (s, now) => serve(s, now)),
  startExpedition: plain<[string]>([text], (s, now, id) => startExpedition(s, id, now)),
  startTutorial: plain<[]>([], (s) => startTutorial(s)),
};

export type RuleName = keyof typeof RULES;
export type RuleArgs<N extends RuleName> = (typeof RULES)[N] extends Rule<infer A, infer _R> ? A : never;
export type RuleResult<N extends RuleName> = ReturnType<(typeof RULES)[N]['run']>;

/** Uma ação já feita, como viaja até o servidor. */
export interface Action {
  name: string;
  args: unknown[];
  /** Instante em que aconteceu, no relógio do jogo. */
  at: number;
}

export function perform<N extends RuleName>(save: SaveData, name: N, args: RuleArgs<N>, now: number): RuleResult<N> {
  return (RULES[name].run as (s: SaveData, now: number, ...a: unknown[]) => RuleResult<N>)(save, now, ...args);
}

/** Repete uma ação vinda de fora. O que for inválido não muda nada. */
export function replay(save: SaveData, { name, args, at }: Action): SaveData {
  if (!Object.hasOwn(RULES, name)) return save;
  const { checks, run } = RULES[name as RuleName] as unknown as Rule<unknown[], { save: SaveData }>;
  // Em JSON, "sem argumento" chega como null.
  const values = checks.map((_, i) => args[i] ?? undefined);
  return checks.every((check, i) => check(values[i])) ? run(save, at, ...values).save : save;
}
