import { describe, expect, it } from 'vitest';
import type { SaveData } from '../shared/save';
import { TEST_SAVE } from '../src/app/testSave';
import { DECORATING } from '../src/config/decorations';
import { EDGES, NODES, PLACES } from '../src/config/village';
import { LAYOUT } from '../src/config/world';
import { DECORATIONS } from '../src/data/decorations';
import { FESTIVALS } from '../src/data/festivals';
import { RESIDENTS } from '../src/data/residents';
import { decorationKinds, feetOf, moveDecoration, nearestSpot, nextSpot, placeDecoration, returnDecoration, snapSpot, spotRefusal, type Spot } from '../src/gameplay/decorating';
import { migrateSave } from '../src/services/migrate';

const rich: SaveData = { ...TEST_SAVE, player: { ...TEST_SAVE.player, coins: 1e6, totalXp: 1e6 } };
/** Gramado livre no meio da ilha. */
const free = (id: string, rotation = 0): Spot => nearestSpot([], id, { u: -4, v: -19, rotation });

describe('lugares para enfeites', () => {
  it('recusa mar, caminho, construção, terreno vazio e horta', () => {
    const at = (u: number, v: number) => spotRefusal([], 'flowerpot', { u, v, rotation: 0 });
    expect(at(-2, 9)).toBe('water');
    for (const [from, to] of EDGES) expect(at((NODES[from][0] + NODES[to][0]) / 2, (NODES[from][1] + NODES[to][1]) / 2), `${from} a ${to}`).not.toBeNull();
    for (const p of [...LAYOUT.lots, ...Object.values(PLACES), LAYOUT.cabin, LAYOUT.stall, LAYOUT.garden, LAYOUT.lighthouse]) expect(at(p.u, p.v), `${p.u},${p.v}`).not.toBeNull();
    for (const [u, v] of [...LAYOUT.roundTrees, ...LAYOUT.pines, ...LAYOUT.bushes]) expect(at(u, v), `${u},${v}`).not.toBeNull();
  });

  it('acha lugar para todos os tipos, em qualquer ângulo', () => {
    for (const d of DECORATIONS) {
      for (let i = 0; i < 8; i++) {
        const spot = free(d.id, i * DECORATING.turn);
        expect(spotRefusal([], d.id, spot), `${d.id} girado ${i}`).toBeNull();
      }
    }
  });

  it('cabe a vila cheia de enfeites variados', () => {
    // Com todos os presentes já ganhos.
    let save: SaveData = {
      ...rich,
      friends: Object.fromEntries(RESIDENTS.map((r) => [r.id, { points: 1e6, giftDay: 0, chatDay: 0, tastes: [] }])),
      festivals: Object.fromEntries(FESTIVALS.map((f) => [f.id, { edition: 2026, lines: [], done: [], gifts: 9 }])),
    };
    for (let i = 0; i < DECORATING.max; i++) {
      // As grandes uma vez; o resto, miudezas repetidas.
      const id = (DECORATIONS[DECORATIONS.length - 1 - i] ?? DECORATIONS[i % 12]!).id;
      // Procura a partir de vários pontos da vila, como faria quem está decorando.
      const starts = Array.from({ length: 35 }, (_, k) => ({ u: ((i + k) % 7) * 5 - 15, v: -6 - ((i + k) % 5) * 4, rotation: 0 }));
      // Para no primeiro lugar que serve: a busca é o que demora.
      let result = placeDecoration(save, id, nearestSpot(save.decorations, id, starts[0]!));
      for (const from of starts.slice(1)) {
        if (!result.refusal) break;
        result = placeDecoration(save, id, nearestSpot(save.decorations, id, from));
      }
      expect(result.refusal, `${id}, o ${i + 1}º`).toBeNull();
      save = result.save;
    }
    expect(placeDecoration(save, 'stones', free('stones')).refusal).toBe('full');
  });

  it('não empilha peças, mas deixa a cerquinha contínua e com canto', () => {
    const first = free('fence');
    const placed = [{ id: 'fence', ...first }];
    expect(spotRefusal(placed, 'stones', first)).toBe('decoration');
    const beside = nextSpot(placed, 'fence', first);
    expect(Math.hypot(beside.u - first.u, beside.v - first.v)).toBeCloseTo(1.4, 5);
    expect(spotRefusal(placed, 'fence', beside)).toBeNull();
    const corner = snapSpot(placed, 'fence', { u: first.u + 0.85, v: first.v + 0.55, rotation: Math.PI / 2 });
    expect([corner.u - first.u, corner.v - first.v].map((n) => +n.toFixed(5))).toEqual([0.7, 0.7]);
  });

  it('gira os apoios junto com a peça', () => {
    const [left, right] = feetOf('garland', { u: 1, v: 2, rotation: Math.PI / 2 });
    expect(left!.map((n) => +n.toFixed(5))).toEqual([1, 4, 0.15]);
    expect(right!.map((n) => +n.toFixed(5))).toEqual([1, 0, 0.15]);
  });
});

describe('comprar, mudar e devolver', () => {
  it('cobra cada cópia e respeita nível e moedas', () => {
    const one = placeDecoration(TEST_SAVE, 'bench', free('bench')).save;
    const two = placeDecoration(one, 'bench', nearestSpot(one.decorations, 'bench', free('bench'))).save;
    expect(two.decorations).toHaveLength(2);
    expect(decorationKinds(two)).toBe(1);
    expect(two.player.coins).toBe(TEST_SAVE.player.coins - 180);
    expect(placeDecoration(TEST_SAVE, 'whale', free('whale')).refusal).toBe('level');
    expect(placeDecoration({ ...rich, player: { ...rich.player, coins: 10 } }, 'bench', free('bench')).refusal).toBe('coins');
    expect(placeDecoration(rich, 'nada', free('bench')).refusal).toBe('unknown');
  });

  it('muda de lugar de graça e aceita ficar onde estava', () => {
    const spot = free('well');
    const save = placeDecoration(rich, 'well', spot).save;
    expect(moveDecoration(save, 0, spot).refusal).toBeNull();
    expect(moveDecoration(save, 0, { u: -2, v: 9, rotation: 0 }).save).toBe(save);
    const moved = moveDecoration(save, 0, { ...spot, rotation: DECORATING.turn }).save;
    expect(moved.decorations[0]!.rotation).toBe(DECORATING.turn);
    expect(moved.player.coins).toBe(save.player.coins);
  });

  it('devolve o preço inteiro', () => {
    const save = placeDecoration(rich, 'well', free('well')).save;
    const back = returnDecoration(save, 0);
    expect(back.coins).toBe(420);
    expect(back.save.player.coins).toBe(rich.player.coins);
    expect(back.save.decorations).toEqual([]);
    expect(returnDecoration(back.save, 0).save).toBe(back.save);
  });
});

describe('save dos enfeites', () => {
  it('traz os enfeites antigos para um lugar livre da ilha nova', () => {
    const old = { ...JSON.parse(JSON.stringify(TEST_SAVE)), version: 7, decorations: ['bench', 'statue', 'sumiu', 'toString'] };
    const { decorations } = migrateSave(old)!;
    expect(decorations.map((d) => d.id)).toEqual(['bench', 'statue']);
    decorations.forEach((d, i) => expect(spotRefusal(decorations, d.id, d, i)).toBeNull());
  });

  it('guarda a versão nova e descarta peças quebradas', () => {
    const piece = { id: 'bench', u: 1, v: 2, rotation: 0.5 };
    const raw = JSON.parse(JSON.stringify({ ...TEST_SAVE, decorations: [piece, { id: 'bench', u: 'x', v: 0, rotation: 0 }, null, 'bench'] }));
    expect(migrateSave(raw)!.decorations).toEqual([piece]);
  });
});
