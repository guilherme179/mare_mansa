import { describe, expect, it } from 'vitest';
import type { SaveData } from '../shared/save';
import { TEST_SAVE } from '../src/app/testSave';
import { SEAS } from '../src/config/seas';
import { createRandom } from '../src/core/random';
import { LEVEL_THRESHOLDS } from '../src/data/levels';
import { FISH } from '../src/data/fish';
import { luckNow, pickSpecies } from '../src/gameplay/catch';
import { villageTime } from '../src/gameplay/day';
import { collectExpedition, expeditionPlan, startExpedition } from '../src/gameplay/expedition';
import { createOrder } from '../src/gameplay/orders';
import { dishOfDay } from '../src/gameplay/restaurant';
import { buyChart, chooseSea, commonCatch, currentSea, isSeaOpen, seaRefusal, seasonFish, speciesIn } from '../src/gameplay/seas';
import { PANELS } from '../src/ui/panels';

const NOON = villageTime(2027, 1, 13, 12);
const DAY = 86_400_000;
const rich: SaveData = { ...TEST_SAVE, player: { ...TEST_SAVE.player, coins: 1e6, totalXp: LEVEL_THRESHOLDS.at(-1)! } };
const all: SaveData = { ...rich, seas: SEAS.slice(1).map((s) => s.id) };

describe('mares', () => {
  it('do mais perto ao mais longe, cada um pede mais e guarda peixes melhores', () => {
    for (let i = 1; i < SEAS.length; i++) {
      const [near, far] = [SEAS[i - 1]!, SEAS[i]!];
      expect(far.minLevel).toBeGreaterThan(near.minLevel);
      expect(far.cost).toBeGreaterThan(near.cost);
      expect(far.travel).toBeGreaterThan(near.travel);
    }
    for (const { id, minLevel } of SEAS) {
      const local = FISH.filter((f) => f.region === id);
      expect(local.length, id).toBeGreaterThanOrEqual(5);
      // Ao chegar já há peixe de mais de uma raridade.
      expect(Math.min(...local.map((f) => f.minLevel))).toBe(minLevel);
      expect(local.every((f) => f.minLevel <= LEVEL_THRESHOLDS.length)).toBe(true);
    }
    expect(new Set(FISH.map((f) => f.id)).size).toBe(FISH.length);
    expect(JSON.stringify([SEAS, FISH])).not.toMatch(/[·—–→]/);
  });

  it('a carta náutica exige nível e moedas, custa uma vez e já leva até lá', () => {
    expect(seaRefusal({ ...rich, player: { ...rich.player, totalXp: 0 } }, 'recife')).toBe('level');
    expect(seaRefusal({ ...rich, player: { ...rich.player, coins: 10 } }, 'recife')).toBe('coins');
    expect(seaRefusal(rich, 'toString')).toBe('unknown');
    expect(seaRefusal(rich, 'costa-rasa')).toBe('owned');
    const { save } = buyChart(rich, 'recife');
    expect(save.player.coins).toBe(1e6 - 3000);
    expect(currentSea(save).id).toBe('recife');
    expect(buyChart(save, 'recife').save).toBe(save);
    expect(chooseSea(save, 'costa-rasa').sea).toBe('costa-rasa');
    expect(chooseSea(save, 'mar-aberto')).toBe(save);
  });

  it('cada mar só dá os próprios peixes, na vara e no barco', () => {
    const random = createRandom(4);
    for (const { id, minLevel } of SEAS) {
      for (let i = 0; i < 200; i++) {
        const fish = pickSpecies(minLevel, random, { region: id });
        expect(fish.region).toBe(id);
        expect(fish.minLevel).toBeLessThanOrEqual(minLevel);
      }
    }
    const trip = startExpedition({ ...all, sea: 'recife', expedition: null }, 'longa', NOON);
    // Trocar de mar com o barco fora não muda a carga.
    const { catches } = collectExpedition(chooseSea(trip, 'mar-aberto'), trip.expedition!.endsAt);
    expect(catches.every((c) => FISH.find((f) => f.id === c.speciesId)!.region === 'recife')).toBe(true);
  });

  it('viagem mais longa demora mais', () => {
    const option = { durationMs: 60_000, catches: 3 };
    expect(expeditionPlan({ ...all, sea: 'mar-aberto' }, option, NOON).durationMs).toBeGreaterThan(expeditionPlan(all, option, NOON).durationMs);
  });

  it('ninguém pede peixe de mar fechado, épico ou lendário', () => {
    expect(commonCatch(rich).every((f) => f.region === 'costa-rasa')).toBe(true);
    const names = new Set(commonCatch(all).map((f) => f.id));
    expect(names.has('mero') || names.has('rei-da-mare')).toBe(false);
    for (let i = 1; i < 300; i++) for (const l of createOrder(all, i, 0, NOON).lines) if (l.form !== 'despensa') expect(names.has(l.speciesId), l.speciesId).toBe(true);
    for (let i = 0; i < 50; i++) expect(names.has(dishOfDay(all, i * 600_000).species.id)).toBe(true);
  });
});

describe('temporada da semana', () => {
  it('dura de segunda a domingo e muda ao longo do ano', () => {
    const monday = villageTime(2027, 1, 11) + 60_000;
    const fish = seasonFish('costa-rasa', 20, monday)!;
    expect(seasonFish('costa-rasa', 20, monday + 7 * DAY - 2 * 60_000)).toBe(fish);
    const year = new Set(Array.from({ length: 52 }, (_, i) => seasonFish('costa-rasa', 20, monday + i * 7 * DAY)!.id));
    expect(year.size).toBeGreaterThanOrEqual(6);
    for (const { id, minLevel } of SEAS) expect(speciesIn(id, minLevel)).toContain(seasonFish(id, minLevel, NOON));
  });

  it('faz o peixe aparecer mais', () => {
    const count = (season?: string): number => {
      const random = createRandom(2);
      return Array.from({ length: 3000 }, () => pickSpecies(20, random, { season })).filter((f) => f.id === 'garoupa').length;
    };
    expect(count('garoupa')).toBeGreaterThan(count() * 1.8);
    expect(luckNow({ ...all, sea: 'recife' }, NOON)).toMatchObject({ region: 'recife', season: seasonFish('recife', 20, NOON)!.id });
  });
});

describe('painéis dos mares', () => {
  const html = (panel: string, tab: string, save: SaveData, level = 20): string =>
    PANELS.find((p) => p.id === panel)!.tabs.find((t) => t.id === tab)!.render({ save, level, now: NOON });

  it('vende cartas, mostra onde se está e deixa trocar', () => {
    const mine = { ...rich, seas: ['recife'], sea: 'recife' };
    const chart = (sea?: string, level = 20): string => PANELS.find((p) => p.id === 'fishing')!.tabs[0]!.render({ save: mine, level, now: NOON, sea });
    // Todos os lugares estão na carta, e ela abre onde se pesca.
    for (const { id } of SEAS) expect(chart()).toContain(`data-action="see-sea" data-arg="${id}"`);
    expect(chart()).toContain('data-action="cast" data-arg="recife"');
    expect(chart()).toMatch(/data-arg="recife" aria-pressed="true"/);
    // Olhar um mar fechado mostra o preço ou o nível, nunca o botão de pescar.
    expect(chart('mar-aberto')).toContain('data-action="chart" data-arg="mar-aberto"');
    expect(chart('mar-aberto')).not.toContain('data-action="cast"');
    expect(chart('mar-aberto', 10)).toContain('Abre no nível 14');
    expect(chart('mar-aberto', 10)).not.toMatch(/data-action="(cast|chart)"/);
    expect(chart('costa-rasa')).toContain('data-action="cast" data-arg="costa-rasa"');
    expect(chart()).not.toMatch(/undefined|NaN/);
  });

  it('o álbum separa os peixes por mar', () => {
    const album = html('inventory', 'album', all);
    expect(album.match(/class="section"/g)).toHaveLength(SEAS.length);
    expect(album).not.toMatch(/undefined|NaN/);
    expect(isSeaOpen(rich, 'recife')).toBe(false);
  });
});
