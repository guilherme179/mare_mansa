import { describe, expect, it } from 'vitest';
import type { PlacedBuilding, SaveData } from '../shared/save';
import { lotViews } from '../src/app/lotViews';
import { TEST_SAVE } from '../src/app/testSave';
import { AREA_DECORATIONS, areaAt, AREAS } from '../src/config/areas';
import { HONEY_PER_HOUR, RARE_BOOST } from '../src/config/buildingLevels';
import { DECORATING } from '../src/config/decorations';
import { EXPEDITIONS } from '../src/config/fishing';
import { BUILD_XP_MAX } from '../src/config/production';
import { SCENERY } from '../src/config/scenery';
import { NODES, PLACES } from '../src/config/village';
import { LAYOUT } from '../src/config/world';
import { BUILDINGS, type BuildingId } from '../src/data/buildings';
import { DISHES } from '../src/data/dishes';
import { LEVEL_THRESHOLDS } from '../src/data/levels';
import { collectHoney, honeyState } from '../src/gameplay/apiary';
import { areaRefusal, availableLots, clearArea, clearing, decorationLimit, freeLots, isAreaOpen, openAreas } from '../src/gameplay/areas';
import { observatoryBoost } from '../src/gameplay/catch';
import { build } from '../src/gameplay/construction';
import { nearestSpot, placeDecoration, spotRefusal } from '../src/gameplay/decorating';
import { expeditionPlan } from '../src/gameplay/expedition';
import { cook, dishUnlocked, missingMaker } from '../src/gameplay/kitchen';
import { unlocksAt } from '../src/gameplay/unlocks';
import { migrateSave } from '../src/services/migrate';
import { distanceToPaths, shoreDistance } from '../src/world/terrain';

const HOUR = 3_600_000;
const T0 = 1_000_000;
const rich: SaveData = { ...TEST_SAVE, player: { ...TEST_SAVE.player, coins: 1e7, totalXp: 1e6 } };
const placed = (buildingId: BuildingId, level = 1): PlacedBuilding => ({ buildingId, lotId: 'centro', readyAt: 0, job: null, ...(level > 1 && { level, upgradedAt: 1 }) });
const village = (buildingId: BuildingId, level = 1): SaveData => ({ ...rich, buildings: [placed(buildingId, level)] });
const ALL = AREAS.map((a) => a.id);

describe('áreas novas', () => {
  it('cobra, limpa com o tempo e só então abre', () => {
    const [area] = AREAS;
    const { save, refusal } = clearArea(rich, area.id, T0);
    expect(refusal).toBeNull();
    expect(save.player.coins).toBe(rich.player.coins - area.cost);
    const end = T0 + area.clearSeconds * 1000;
    expect(clearing(save, area.id, T0)).toBe(0);
    expect(clearing(save, area.id, (T0 + end) / 2)).toBeCloseTo(0.5);
    expect(isAreaOpen(save, area.id, end - 1)).toBe(false);
    expect(openAreas(save, end)).toEqual([area.id]);
    expect(clearArea(save, area.id, T0)).toEqual({ save, refusal: 'owned' });
  });

  it('recusa sem nível, sem moedas e o que não existe', () => {
    expect(areaRefusal(TEST_SAVE, 'enseada')).toBe('level');
    expect(areaRefusal({ ...rich, player: { ...rich.player, coins: 10 } }, 'enseada')).toBe('coins');
    expect(areaRefusal(rich, 'toString')).toBe('unknown');
  });

  it('terrenos só valem com a área aberta', () => {
    expect(availableLots(rich, T0).every((l) => !l.area)).toBe(true);
    const open = { ...rich, areas: { enseada: T0 } };
    expect(freeLots(open, T0)).toHaveLength(freeLots(rich, T0).length + 2);
    const ids = (save: SaveData) => availableLots(save, T0).map((l) => l.id);
    expect(build(rich, 'kiosk', 'enseada-1', T0, ids(rich)).refusal).toBe('occupied');
    expect(build(open, 'kiosk', 'enseada-1', T0, ids(open)).refusal).toBeNull();
  });

  it('há lugar para todas as construções, e a vila antiga não perdeu nenhum', () => {
    expect(LAYOUT.lots.length).toBeGreaterThanOrEqual(BUILDINGS.length);
    for (const l of LAYOUT.lots) expect(areaAt(l.u, l.v), l.id).toBe(l.area ?? null);
    for (const p of Object.values(PLACES)) expect(areaAt(p.u, p.v)).toBeNull();
  });

  it('a placa fica do lado de cá, perto do fim da trilha', () => {
    const gates = { enseada: NODES.westGate, bosque: NODES.northGate, mirante: NODES.eastGate };
    for (const { id, sign } of AREAS) {
      expect(areaAt(sign.u, sign.v), id).toBeNull();
      expect(shoreDistance(sign.u, sign.v), id).toBeGreaterThan(1);
      const [u, v] = gates[id];
      expect(Math.hypot(sign.u - u, sign.v - v), id).toBeLessThan(3);
    }
  });

  it('o cenário fica na área, em terra e fora de trilhas e terrenos', () => {
    for (const { id } of AREAS) {
      for (const [u, v, r] of SCENERY[id].blocks) {
        expect(areaAt(u, v), `${id} ${u},${v}`).toBe(id);
        expect(shoreDistance(u, v), `${id} ${u},${v}`).toBeGreaterThan(0.2);
        expect(distanceToPaths(u, v), `${id} ${u},${v}`).toBeGreaterThan(r + 0.3);
        for (const l of LAYOUT.lots) expect(Math.hypot(u - l.u, v - l.v), `${id} ${u},${v}`).toBeGreaterThan(r + 1.9);
      }
    }
  });
});

describe('enfeites nas áreas novas', () => {
  it('só com a área aberta', () => {
    for (const { id, view } of AREAS) {
      const spot = nearestSpot([], 'flowerpot', { u: view.u, v: view.v, rotation: 0 }, ALL);
      expect(spotRefusal([], 'flowerpot', spot, null, ALL), id).toBeNull();
      expect(spotRefusal([], 'flowerpot', spot), id).toBe('wild');
      expect(placeDecoration(rich, 'flowerpot', spot, T0).refusal, id).toBe('wild');
      expect(placeDecoration({ ...rich, areas: { [id]: T0 } }, 'flowerpot', spot, T0).refusal, id).toBeNull();
    }
  });

  it('cada área aberta deixa ter mais enfeites', () => {
    expect(decorationLimit(rich, T0)).toBe(DECORATING.max);
    expect(decorationLimit({ ...rich, areas: { enseada: T0, bosque: T0 + 1 } }, T0)).toBe(DECORATING.max + AREA_DECORATIONS);
  });
});

describe('construções novas', () => {
  it('o Apiário junta mel até encher e guarda o pedaço que sobrou', () => {
    const save = village('apiary');
    const at = 2.5 * HOUR;
    expect(honeyState(save.buildings[0]!, at)).toMatchObject({ amount: 2, cap: 8 });
    const first = collectHoney(save, 'centro', at);
    expect(first.honey).toBe(2);
    expect(first.save.pantry.mel).toBe(2);
    expect(collectHoney(first.save, 'centro', at).save).toBe(first.save);
    expect(collectHoney(first.save, 'centro', 3 * HOUR).honey).toBe(1);
    expect(honeyState(save.buildings[0]!, 99 * HOUR)!.amount).toBe(8);
    expect(collectHoney(save, 'centro', 99 * HOUR).save.buildings[0]!.collectedAt).toBe(99 * HOUR);
    expect(honeyState(placed('apiary', 4), 2 * HOUR)!.amount).toBe(2 * HONEY_PER_HOUR[3]);
    expect(collectHoney(village('inn'), 'centro', at).honey).toBe(0);
  });

  it('recolher de hora em hora rende o mesmo que recolher no fim', () => {
    let save = village('apiary', 2);
    for (let i = 1; i <= 10; i++) save = collectHoney(save, 'centro', i * 0.7 * HOUR).save;
    expect(save.pantry.mel).toBe(collectHoney(village('apiary', 2), 'centro', 7 * HOUR).honey);
  });

  it('o mel pronto acende a bolinha', () => {
    const status = (now: number) => lotViews(village('apiary'), now)[0]!.status;
    expect(status(HOUR)).toBe('idle');
    expect(status(2 * HOUR)).toBe('ready');
  });

  it('o Estaleiro melhora as expedições', () => {
    const [option] = EXPEDITIONS;
    const base = expeditionPlan(rich, option, T0);
    const better = expeditionPlan(village('shipyard', 4), option, T0);
    expect(better.catches).toBeGreaterThan(base.catches);
    expect(better.durationMs).toBeLessThan(base.durationMs);
  });

  it('o Observatório traz mais peixe raro', () => {
    expect(observatoryBoost(rich, T0)).toBe(1);
    expect(observatoryBoost(village('observatory', 4), T0)).toBe(RARE_BOOST[3]);
  });

  it('prato com mel pede o Apiário de pé', () => {
    const dish = DISHES.find((d) => d.id === 'glaceado')!;
    const save: SaveData = { ...rich, inventory: { 'tainha:normal:file': 2 }, pantry: { mel: 1, limao: 2 }, buildings: [placed('kitchen'), { ...placed('fishmonger'), lotId: 'leste' }] };
    expect(missingMaker(save, dish, T0)).toBe('apiary');
    expect(cook(save, dish.id, T0)).toBe(save);
    const ready = { ...save, buildings: [...save.buildings, { ...placed('apiary'), lotId: 'norte' }] };
    expect(dishUnlocked(ready, dish, T0)).toBe(true);
    expect(cook(ready, dish.id, T0)).toMatchObject({ pantry: {}, inventory: {}, kitchen: { jobs: [{ dishId: 'glaceado' }] } });
  });

  it('obra cara não dá um nível inteiro', () => {
    const { save } = build(rich, 'observatory', 'centro', T0, ['centro']);
    expect(save.player.totalXp - rich.player.totalXp).toBe(BUILD_XP_MAX);
  });
});

describe('níveis 11 a 20', () => {
  it('cada um traz novidade e custa mais que o anterior', () => {
    expect(LEVEL_THRESHOLDS).toHaveLength(20);
    for (let level = 11; level <= 20; level++) {
      expect(unlocksAt(level), `nível ${level}`).not.toHaveLength(0);
      if (level > 12) expect(LEVEL_THRESHOLDS[level - 1]! - LEVEL_THRESHOLDS[level - 2]!).toBeGreaterThan(LEVEL_THRESHOLDS[level - 2]! - LEVEL_THRESHOLDS[level - 3]!);
    }
  });

  it('o save antigo ganha as áreas fechadas; valores estragados somem', () => {
    const { areas: _, ...old } = JSON.parse(JSON.stringify(TEST_SAVE));
    expect(migrateSave({ ...old, version: 8 })).toEqual({ ...TEST_SAVE, areas: {} });
    expect(migrateSave({ ...TEST_SAVE, areas: { enseada: 5, bosque: 'já' } })!.areas).toEqual({ enseada: 5 });
  });
});
