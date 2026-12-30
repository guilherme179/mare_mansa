import { describe, expect, it } from 'vitest';
import { INITIAL_SAVE } from '../src/config/game';
import { createRandom } from '../src/core/random';
import { FISH } from '../src/data/fish';
import { pickSpecies, receiveCatch } from '../src/gameplay/catch';
import { collectExpedition, startExpedition } from '../src/gameplay/expedition';
import { castLine, catchOf, stepFishing, type FishingState } from '../src/gameplay/fishing';
import { sellItem } from '../src/gameplay/market';
import { migrateSave } from '../src/services/migrate';

type Strategy = (s: FishingState) => boolean;

function play(speciesId: string, strategy: Strategy, seed = 1): FishingState {
  const random = createRandom(seed);
  let state = castLine(FISH.find((f) => f.id === speciesId)!, 1, random);
  let held = false;
  for (let i = 0; i < 60 * 90 && state.phase !== 'caught' && state.phase !== 'escaped'; i++) {
    const holding = strategy(state);
    state = stepFishing(state, 1 / 60, { holding, pressed: holding && !held }, random);
    held = holding;
  }
  return state;
}

/** Segue o peixe, antecipando a inércia da barra. */
const follow: Strategy = (s) =>
  s.phase === 'bite' || (s.phase === 'reeling' && s.fishPos > s.barPos + s.barSize / 2 + s.barSpeed * 0.25);

describe('minigame', () => {
  it('quem acompanha o peixe pesca todas as espécies', () => {
    for (const species of FISH) {
      for (let seed = 1; seed <= 20; seed++) {
        expect(play(species.id, follow, seed).phase, `${species.id} #${seed}`).toBe('caught');
      }
    }
  });

  it('dá qualidade conforme o tempo com o peixe na barra', () => {
    expect(['boa', 'excelente']).toContain(catchOf(play('sardinha', follow))!.quality);
  });

  it('pune quem não joga, quem se apressa e quem não reage', () => {
    let hooked = false;
    const hookOnly: Strategy = (s) => {
      if (s.phase !== 'bite' || hooked) return false;
      return (hooked = true);
    };
    expect(play('robalo', hookOnly).reason).toBe('lost');
    expect(play('tainha', (s) => s.phase === 'waiting').reason).toBe('early');
    expect(play('tainha', () => false).reason).toBe('late');
  });

  it('mantém barra e peixe dentro da coluna', () => {
    play('robalo', (s) => {
      expect(s.barPos).toBeGreaterThanOrEqual(0);
      expect(s.barPos + s.barSize).toBeLessThanOrEqual(1.0001);
      expect(s.fishPos).toBeGreaterThanOrEqual(0);
      expect(s.fishPos).toBeLessThanOrEqual(1);
      return follow(s);
    });
  });
});

describe('capturas', () => {
  it('só sorteia espécies liberadas no nível', () => {
    const random = createRandom(5);
    for (let i = 0; i < 300; i++) expect(pickSpecies(1, random).minLevel).toBe(1);
  });

  it('dá bônus apenas na primeira captura', () => {
    const fish = { speciesId: 'sardinha', quality: 'boa', weightKg: 0.1 } as const;
    const first = receiveCatch(INITIAL_SAVE, fish);
    const second = receiveCatch(first.save, fish);
    expect(first.isNew).toBe(true);
    expect(second.isNew).toBe(false);
    expect(first.xp).toBeGreaterThan(second.xp);
    expect(second.save.inventory['sardinha:boa']).toBe(2);
  });
});

describe('expedição', () => {
  const sent = startExpedition(INITIAL_SAVE, 'curta', 1000);

  it('não permite duas ao mesmo tempo nem recolher antes da hora', () => {
    expect(startExpedition(sent, 'longa', 2000)).toBe(sent);
    expect(collectExpedition(sent, sent.expedition!.endsAt - 1).save).toBe(sent);
  });

  it('entrega o mesmo resultado para a mesma semente, uma única vez', () => {
    const a = collectExpedition(sent, sent.expedition!.endsAt);
    expect(a.catches).toHaveLength(3);
    expect(collectExpedition(sent, sent.expedition!.endsAt + 5000).catches).toEqual(a.catches);
    expect(a.save.expedition).toBeNull();
    expect(collectExpedition(a.save, Number.MAX_SAFE_INTEGER).catches).toEqual([]);
  });
});

describe('mercado', () => {
  const stocked = { ...INITIAL_SAVE, inventory: { 'tainha:excelente': 2 } };

  it('paga o preço com bônus de qualidade e concede XP', () => {
    const sale = sellItem(stocked, 'tainha:excelente', 2);
    expect(sale.coins).toBe(28);
    expect(sale.save.player.coins).toBe(INITIAL_SAVE.player.coins + 28);
    expect(sale.save.player.totalXp).toBeGreaterThan(INITIAL_SAVE.player.totalXp);
    expect(sale.save.inventory).toEqual({});
  });

  it('recusa vender o que não existe', () => {
    for (const [key, quantity] of [['tainha:excelente', 3], ['tainha:excelente', -1], ['dragao:boa', 1]] as const) {
      expect(sellItem(stocked, key, quantity).save).toBe(stocked);
    }
  });
});

describe('migração do save', () => {
  it('atualiza um save da versão 1 sem perder o progresso', () => {
    const old = { version: 1, player: { coins: 99, gems: 1, totalXp: 120 }, inventory: {}, buildings: [] };
    expect(migrateSave(old)).toMatchObject({ version: 13, player: { coins: 99, totalXp: 120 }, expedition: null, discovered: {} });
  });
});
