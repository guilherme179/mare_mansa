import { describe, expect, it } from 'vitest';
import type { SaveData } from '../shared/save';
import { createActions, createDispatch } from '../src/app/actions';
import { TEST_SAVE } from '../src/app/testSave';
import { createRandom } from '../src/core/random';
import { Store } from '../src/core/Store';
import { villageTime } from '../src/gameplay/day';
import { land, throwLine } from '../src/gameplay/line';
import { replay, RULES, type Action } from '../src/gameplay/perform';
import { migrateSave } from '../src/services/migrate';

const NOON = villageTime(2027, 1, 13, 12);
const START: SaveData = { ...TEST_SAVE, seed: 77 };
const LATER = 3_600_000;

describe('porta única das ações', () => {
  it('repetir as ações registradas chega ao mesmo save, byte a byte', () => {
    let time = NOON;
    const log: Action[] = [];
    const store = new Store(START);
    const dispatch = createDispatch(store, () => time, (a) => log.push(a));
    const game = createActions(store, dispatch, () => time);
    game.refreshOrders();
    game.plant('tomate', 3);
    game.sell('sardinha:normal', 2);
    game.build('smokehouse', 'lot-1');
    game.startExpedition('curta');
    game.chat('nico');
    dispatch('placeDecoration', 'pot', { u: -4, v: -19, rotation: 0.1 + 0.2 });
    for (let i = 0; i < 5; i++) {
      dispatch('cast');
      time += LATER;
      dispatch('land', 'boa');
    }
    game.collectExpedition();
    game.harvest();
    game.refreshOrders();
    expect(store.get().stats).toMatchObject({ caught: 5, expeditions: 1, harvested: 6 });
    // Como chega ao servidor: por JSON, a partir do mesmo começo.
    const server = (JSON.parse(JSON.stringify(log)) as Action[]).reduce(replay, JSON.parse(JSON.stringify(START)) as SaveData);
    expect(JSON.stringify(server)).toBe(JSON.stringify(store.get()));
  });

  it('só registra o que mudou alguma coisa', () => {
    const log: Action[] = [];
    const store = new Store(START);
    const dispatch = createDispatch(store, () => villageTime(2027, 6, 15), (a) => log.push(a));
    dispatch('sell', 'nada:normal', 1);
    dispatch('build', 'smokehouse', 'lugar-nenhum');
    dispatch('land', 'excelente');
    expect(log).toEqual([]);
    dispatch('refresh');
    dispatch('refresh');
    expect(log).toHaveLength(1);
  });

  it('nome ou argumento inventado não muda nada', () => {
    const bad: Action[] = [
      { name: 'toString', args: [], at: NOON },
      { name: '__proto__', args: [], at: NOON },
      { name: 'sell', args: [], at: NOON },
      { name: 'sell', args: ['sardinha:normal', -5], at: NOON },
      { name: 'sell', args: ['sardinha:normal', 1.5], at: NOON },
      { name: 'sell', args: ['sardinha:normal', '1'], at: NOON },
      { name: 'land', args: ['perfeita'], at: NOON },
      { name: 'placeDecoration', args: ['pot', { u: 1e9, v: 0, rotation: 0 }], at: NOON },
      { name: 'placeDecoration', args: ['pot', null], at: NOON },
    ];
    for (const action of bad) expect(replay(START, action), JSON.stringify(action)).toBe(START);
  });

  it('aguenta milhares de ações malucas sem quebrar o save', () => {
    const random = createRandom(12);
    const junk = ['', 'sardinha', 'sardinha:normal', 'constructor', '__proto__', 'hasOwnProperty', 'cida', 'tomate', 'lot-1', 'smokehouse', 'pot', 'caldo', 'junina', 'recife', 'boa', 0, 1, 2, 7, 1e6, -1, 0.5, null, { u: -4, v: -19, rotation: 0 }, [], true];
    const names = Object.keys(RULES);
    let save = START;
    let time = NOON;
    for (let i = 0; i < 6000; i++) {
      time += random() * 600_000;
      const args = Array.from({ length: Math.floor(random() * 4) }, () => junk[Math.floor(random() * junk.length)]);
      save = replay(save, { name: names[Math.floor(random() * names.length)]!, args, at: time });
      if (i % 100) continue;
      expect(save.player.coins).toBeGreaterThanOrEqual(0);
      expect(Object.values(save.inventory).every((n) => Number.isSafeInteger(n) && n >= 0)).toBe(true);
      expect(migrateSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
    }
    expect(save.player.totalXp).toBeGreaterThan(START.player.totalXp);
  });
});

describe('linha na água', () => {
  it('o peixe é decidido no lançamento, e recarregar não muda a sorte', () => {
    expect(throwLine(START, NOON)).toEqual(throwLine(START, NOON));
    const many = Array.from({ length: 60 }, (_, casts) => throwLine({ ...START, casts }, NOON).line!);
    expect(new Set(many.map((l) => l.speciesId)).size).toBeGreaterThan(3);
    expect(new Set(many.map((l) => l.weightKg)).size).toBeGreaterThan(30);
  });

  it('não entrega peixe cedo demais, duas vezes ou sem lançar', () => {
    const cast = throwLine(START, NOON);
    expect(land(cast, 'boa', NOON).save).toBe(cast);
    expect(cast.line!.readyAt - NOON).toBeGreaterThan(1500);
    const { save, caught } = land(cast, 'boa', NOON + LATER);
    expect(caught).toMatchObject({ speciesId: cast.line!.speciesId, quality: 'boa' });
    expect(land(save, 'boa', NOON + LATER).save).toBe(save);
  });

  it('gasta a isca ao lançar', () => {
    const baited: SaveData = { ...START, baits: { minhoca: 1 }, activeBait: 'minhoca' };
    expect(throwLine(baited, NOON)).toMatchObject({ baits: { minhoca: 0 }, activeBait: null, casts: 1 });
  });
});
