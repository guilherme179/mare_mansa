import { describe, expect, it } from 'vitest';
import { INITIAL_SAVE } from '../src/config/game';
import { CAST, MINIGAME } from '../src/config/fishing';
import { SEAS } from '../src/config/seas';
import { createRandom } from '../src/core/random';
import { FISH, type RegionId } from '../src/data/fish';
import { FISH_PATTERNS, patternOf } from '../src/data/fishPatterns';
import { fishGeometry } from '../src/entities/fishing/fishModel';
import { approach, APPROACH_SECONDS, fight } from '../src/entities/fishing/fishMoves';
import { createFishingStage } from '../src/entities/fishing/FishingStage';
import { ahead, spotOf } from '../src/config/seaSpots';
import { EyeCamera } from '../src/render/EyeCamera';
import { Group, Vector3 } from 'three';
import { CAMERA } from '../src/config/camera';
import { FishingController } from '../src/app/FishingController';
import type { FishingScene } from '../src/app/FishingScene';
import { createDispatch } from '../src/app/actions';
import { Store } from '../src/core/Store';
import type { SaveData } from '../shared/save';
import { castLine, startAim, stepAim, stepFishing, type AnglingState, type FishingState } from '../src/gameplay/fishing';

const STEP = 1 / 60;
const sardine = FISH[0]!;

describe('lance', () => {
  const hold = (seconds: number) => {
    let state: ReturnType<typeof startAim> = { ...startAim(), elapsed: CAST.ready };
    for (let t = 0; t < seconds; t += STEP) state = stepAim(state, STEP, { pressed: t === 0, holding: true }).state;
    return state;
  };

  it('segurar dá força até o máximo e depois ela volta; soltar lança', () => {
    expect(hold(CAST.charge * 0.5).power).toBeCloseTo(0.5, 1);
    expect(hold(CAST.charge).power).toBeGreaterThan(0.95);
    expect(hold(CAST.charge * 1.5).power).toBeCloseTo(0.5, 1);
    const ready = hold(CAST.charge);
    expect(stepAim(ready, STEP, { pressed: false, holding: false })).toEqual({ state: ready, thrown: true });
  });

  it('um toque rápido já lança, e parado não acontece nada', () => {
    const ready = { ...startAim(), elapsed: CAST.ready };
    expect(stepAim(ready, STEP, { pressed: true, holding: false }).thrown).toBe(true);
    expect(stepAim(ready, STEP, { pressed: false, holding: false }).thrown).toBe(false);
    expect(stepAim(startAim('travel'), STEP, { pressed: true, holding: true }).thrown).toBe(false);
  });

  it('a linha voa antes de esperar, e tocar durante o voo não espanta o peixe', () => {
    let state = castLine(sardine, 1, createRandom(1), 1, undefined, 1);
    let seconds = 0;
    while (state.phase === 'casting') {
      state = stepFishing(state, STEP, { pressed: true, holding: true }, createRandom(1));
      seconds += STEP;
    }
    expect(state.phase).toBe('waiting');
    expect(seconds).toBeCloseTo(CAST.flight[1], 1);
  });

  it('o lance caprichado chama o peixe antes, mas nunca antes do que o servidor aceita', () => {
    const wait = (power: number, random = createRandom(4)): FishingState => castLine(sardine, 1, random, 1, undefined, power);
    expect(wait(1).biteDelay).toBeCloseTo(wait(0).biteDelay * CAST.sweetBite);
    // O servidor cobra a espera mínima com folga de 20%; o voo da linha cobre o resto.
    const least = wait(CAST.sweet, () => 0);
    expect(least.flight + least.biteDelay).toBeGreaterThan(MINIGAME.biteDelay[0]);
  });
});

describe('controle da pesca', () => {
  function setup(sea: RegionId = 'recife') {
    const calls: string[] = [];
    let ready = (): void => {};
    const scene: FishingScene = {
      enter: (region, done) => { calls.push(`enter ${region}`); ready = done; },
      leave: () => void calls.push('leave'),
      skip: () => void calls.push('skip'),
    };
    const store = new Store<SaveData>({ ...structuredClone(INITIAL_SAVE), seed: 7, seas: ['recife'], sea });
    const fishing = new FishingController(store, createDispatch(store, () => 1e12), scene, createRandom(3));
    const seen: (AnglingState['phase'] | null)[] = [];
    fishing.onChange((s) => { if (seen.at(-1) !== (s?.phase ?? null)) seen.push(s?.phase ?? null); });
    const run = (seconds: number): void => { for (let t = 0; t < seconds; t += STEP) fishing.update(STEP); };
    return { fishing, store, calls, seen, run, arrive: () => ready() };
  }

  it('viaja, espera o lance e só gasta a sorte quando a linha sai', () => {
    const { fishing, store, calls, seen, run, arrive } = setup();
    fishing.cast();
    run(1);
    expect([calls, seen, store.get().casts]).toEqual([['enter recife'], ['travel'], 0]);
    fishing.setHolding(true);
    expect(calls.at(-1)).toBe('skip');
    arrive();
    fishing.setHolding(false);
    run(1);
    expect([seen.at(-1), store.get().casts]).toEqual(['aiming', 0]);
    fishing.setHolding(true);
    run(0.5);
    fishing.setHolding(false);
    run(0.1);
    expect([seen.at(-1), store.get().casts]).toEqual(['casting', 1]);
    // Lançar de novo no mesmo mar não viaja outra vez.
    fishing.cast();
    expect(fishing.state?.phase).toBe('aiming');
    expect(calls.filter((c) => c.startsWith('enter'))).toHaveLength(1);
    fishing.stop();
    fishing.stop();
    expect(calls.filter((c) => c === 'leave')).toHaveLength(1);
  });

  it('pescar mais só devolve a vara: o toque de confirmação, mesmo segurado, não dá força', () => {
    const { fishing, arrive, run, store } = setup();
    fishing.cast();
    arrive();
    run(CAST.ready + 0.1);
    fishing.setHolding(true);
    run(0.3);
    fishing.setHolding(false);
    run(0.05);
    expect(store.get().casts).toBe(1);
    // O dedo que confirmou ainda está na tela, e o segundo toque de um clique duplo também não vale.
    fishing.setHolding(true);
    fishing.cast();
    run(CAST.ready + 0.5);
    expect(fishing.state).toMatchObject({ phase: 'aiming', charging: false, power: 0 });
    fishing.setHolding(false);
    run(0.1);
    fishing.cast();
    run(0.1);
    fishing.setHolding(true);
    fishing.setHolding(false);
    run(1);
    expect([fishing.state?.phase, store.get().casts]).toEqual(['aiming', 1]);
    // Com a vara pronta, um toque novo vale.
    fishing.setHolding(true);
    run(0.3);
    expect(fishing.state).toMatchObject({ phase: 'aiming', charging: true });
  });

  it('quem desiste no meio da viagem não acorda com a vara na mão', () => {
    const { fishing, arrive, seen } = setup();
    fishing.cast();
    fishing.stop();
    arrive();
    expect(fishing.state).toBeNull();
    expect(seen).toEqual(['travel', null]);
  });
});

describe('peixes na água', () => {
  it('toda espécie tem um molde do próprio mar, e cada mar tem pelo menos três', () => {
    for (const fish of FISH) {
      expect(FISH_PATTERNS.filter((p) => p.species.includes(fish.id)), fish.id).toHaveLength(1);
      expect(patternOf(fish.id).region, fish.id).toBe(fish.region);
    }
    for (const { id } of SEAS) expect(FISH_PATTERNS.filter((p) => p.region === id).length, id).toBeGreaterThanOrEqual(3);
  });

  it.each(FISH_PATTERNS.map((p) => [p.id, p] as const))('%s cabe no orçamento e tem o focinho para a frente', (_id, pattern) => {
    const g = fishGeometry(pattern);
    expect([...g.getAttribute('position').array].every(Number.isFinite)).toBe(true);
    expect(g.index!.count / 3).toBeLessThan(2000);
    g.computeBoundingBox();
    expect(g.boundingBox!.max.z).toBeGreaterThan(0.48);
    expect(g.boundingBox!.min.z).toBeLessThan(-0.3);
  });

  it('chega sem saltos até encostar o focinho na isca', () => {
    for (const { approach: style, length } of FISH_PATTERNS) {
      let last = approach(style, APPROACH_SECONDS, length, 1);
      expect(approach(style, APPROACH_SECONDS + 1, length, 1).hidden).toBe(true);
      expect(Math.hypot(last.x, last.z), style).toBeGreaterThan(2.5 * (style === 'fundo' ? 0.5 : 1));
      for (let left = APPROACH_SECONDS; left >= 0; left -= STEP) {
        const now = approach(style, left, length, 1);
        expect(Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z), `${style} a ${left.toFixed(2)}s`).toBeLessThan(0.45);
        expect(now.y).toBeLessThan(0);
        last = now;
      }
      expect(last.z).toBeCloseTo(0);
      expect(last.x - length / 2).toBeCloseTo(Math.max(0.16, 1 - length / 2), 1);
    }
  });

  it.each(FISH_PATTERNS.map((p) => [p.id, p] as const))('%s nada para a frente e termina de frente para a isca', (_id, pattern) => {
    const species = FISH.find((f) => f.id === pattern.species[0])!;
    const stage = createFishingStage(() => 0);
    const eye = new EyeCamera();
    eye.resize(1280, 800);
    eye.enter(spotOf(species.region), true);
    eye.update(STEP, { position: new Vector3(30, 40, 30), target: new Vector3(), height: 20 });
    stage.setPlace(species.region, 0x2288aa);
    const [bu, bv] = ahead(spotOf(species.region), spotOf(species.region).reach[0]);
    const hero = stage.object.getObjectByName('hero-fish')!;
    let state: FishingState = { ...castLine(species, 1, createRandom(5), 5, undefined, 0), biteDelay: 5 };
    let [last, frames, backwards, time] = [new Vector3(), 0, 0, 0];
    while (state.phase === 'casting' || (state.phase === 'waiting' && state.biteDelay - state.elapsed > STEP * 2)) {
      state = stepFishing(state, STEP, { pressed: false, holding: false }, createRandom(5));
      last.copy(hero.position);
      stage.play(state, eye, STEP, (time += STEP));
      const [du, dv] = [hero.position.x - last.x, hero.position.z - last.z];
      if (state.phase !== 'waiting' || !hero.visible || Math.hypot(du, dv) < 0.005) continue;
      frames++;
      if (Math.sin(hero.rotation.y) * du + Math.cos(hero.rotation.y) * dv < 0) backwards++;
    }
    expect(state.phase).toBe('waiting');
    expect(frames).toBeGreaterThan(20);
    // Na beliscada ele recua um nada, de frente para a isca; nadar de ré, nunca.
    expect(backwards / frames).toBeLessThan(0.15);
    const [du, dv] = [bu - hero.position.x, bv - hero.position.z];
    expect((Math.sin(hero.rotation.y) * du + Math.cos(hero.rotation.y) * dv) / Math.hypot(du, dv)).toBeGreaterThan(0.95);
  });

  it.each(FISH_PATTERNS.map((p) => [p.id, p] as const))('%s fica preso pela boca: a boia acompanha o focinho, nunca o rabo', (_id, pattern) => {
    const species = FISH.find((f) => f.id === pattern.species[0])!;
    const spot = spotOf(species.region);
    const stage = createFishingStage(() => 0);
    const eye = new EyeCamera();
    eye.resize(1280, 800);
    eye.enter(spot, true);
    eye.update(STEP, { position: new Vector3(30, 40, 30), target: new Vector3(), height: 20 });
    stage.setPlace(species.region, 0x2288aa);
    const hero = stage.object.getObjectByName('hero-fish')!;
    const float = stage.object.getObjectByName('bobber')!;
    const [nose, tail] = [new Vector3(), new Vector3()];
    let state: FishingState = { ...castLine(species, 1, createRandom(5), 5, undefined, 0), biteDelay: 4, barSize: 0.9, gainBoost: 0.4 };
    let [time, hooked] = [0, 0];
    for (let t = 0; t < 14 && state.phase !== 'escaped'; t += STEP) {
      const was = state.phase;
      state = stepFishing(state, STEP, { pressed: was === 'bite' && state.elapsed > 0.4, holding: state.fishPos > state.barPos + state.barSize / 2 }, createRandom(Math.round(t * 60)));
      stage.play(state, eye, STEP, (time += STEP));
      if (!['bite', 'reeling', 'caught'].includes(state.phase) || (state.phase === 'bite' && state.elapsed < 0.25)) continue;
      hooked++;
      nose.set(0, 0, 0.5).multiplyScalar(hero.scale.z).applyEuler(hero.rotation).add(hero.position);
      tail.set(0, 0, -0.5).multiplyScalar(hero.scale.z).applyEuler(hero.rotation).add(hero.position);
      expect(nose.distanceTo(float.position), `${state.phase} em ${state.elapsed.toFixed(2)}`).toBeLessThan(0.36);
      expect(nose.distanceTo(float.position)).toBeLessThan(tail.distanceTo(float.position));
    }
    expect(hooked).toBeGreaterThan(200);
  });

  it('o boneco fica à vista até a câmera entrar nos olhos dele, e só então a vara sobe', () => {
    const stage = createFishingStage(() => 0);
    const eye = new EyeCamera();
    eye.resize(1280, 800);
    stage.setPlace('costa-rasa', 0x2288aa);
    // A câmera anda no mundo, e a pesca no plano girado da vila.
    const village = new Group().add(stage.object);
    village.rotation.y = CAMERA.azimuth;
    const fisher = stage.object.getObjectByName('fisher')!;
    const rod = (): boolean => eye.hands.getObjectByName('rod')!.visible;
    const seen: string[] = [];
    let time = 0;
    const play = (state: AnglingState | null): void => {
      eye.update(STEP, { position: new Vector3(30, 40, 30), target: new Vector3(), height: 20 });
      stage.play(state, eye, STEP, (time += STEP));
      const now = [fisher.visible && 'boneco', rod() && 'vara'].filter(Boolean).join(' e ') || 'nada';
      if (seen.at(-1) !== now) seen.push(now);
    };
    play(null);
    eye.enter(spotOf('costa-rasa'));
    for (let t = 0; t < 1.6; t += STEP) play(startAim('travel'));
    // Nunca duas varas ao mesmo tempo.
    expect(seen.filter((x) => x !== 'nada')).toEqual(['boneco', 'vara']);
    // Dando força, o alvo mostra onde a boia cai.
    const mark = stage.object.getObjectByName('cast-mark')!;
    play({ ...startAim(), elapsed: 1 });
    expect(mark.visible).toBe(false);
    play({ ...startAim(), charging: true, power: 1 });
    const far = ahead(spotOf('costa-rasa'), spotOf('costa-rasa').reach[1]);
    expect(mark.visible).toBe(true);
    expect([mark.position.x, mark.position.z]).toEqual(far);
  });

  it('na briga, vem chegando conforme a captura enche', () => {
    expect(fight(0.5, 1, 6).distance).toBeLessThan(fight(0.5, 0.3, 6).distance);
    expect(fight(0, 0.5, 6).side).toBeLessThan(0);
    expect(fight(1, 0.5, 6).side).toBeGreaterThan(0);
  });
});
