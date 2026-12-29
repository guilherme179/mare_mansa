/** Minigame de pesca como máquina de estados pura: espera -> fisgada -> briga -> fim. */
import { FIGHT, MINIGAME, QUALITIES, type Quality } from '../config/fishing';
import type { Behavior, FishSpecies } from '../data/fish';
import { rollWeight, type Catch, type Random } from './catch';

export type Phase = 'waiting' | 'bite' | 'reeling' | 'caught' | 'escaped';
export type EscapeReason = 'early' | 'late' | 'lost';

export interface FishingState {
  phase: Phase;
  species: FishSpecies;
  weightKg: number;
  /** Tempo na fase atual, em segundos. */
  elapsed: number;
  biteDelay: number;
  /** Posições na coluna: 0 = fundo, 1 = superfície. `barPos` é a base da barra. */
  barPos: number;
  barSize: number;
  /** Multiplicador do ganho de captura (molinete). */
  gainBoost: number;
  barSpeed: number;
  fishPos: number;
  fishSpeed: number;
  fishTarget: number;
  nextTurn: number;
  /** O peixe está dentro da barra. */
  inside: boolean;
  insideTime: number;
  progress: number;
  reason?: EscapeReason;
}

export interface FishingInput {
  /** Botão apertado neste passo (borda de subida). */
  pressed: boolean;
  holding: boolean;
}

export interface Gear {
  barBonus: number;
  gainBonus: number;
  biteFactor?: number;
}

export function castLine(
  species: FishSpecies,
  random: Random,
  level = 1,
  gear: Gear = { barBonus: 0, gainBonus: 0 },
): FishingState {
  const [min, max] = MINIGAME.biteDelay;
  return {
    phase: 'waiting',
    species,
    weightKg: rollWeight(species, random),
    elapsed: 0,
    biteDelay: (min + random() * (max - min)) * (gear.biteFactor ?? 1),
    barPos: 0,
    barSize: MINIGAME.barSize + MINIGAME.barPerLevel * (level - 1) + gear.barBonus,
    gainBoost: 1 + gear.gainBonus,
    barSpeed: 0,
    fishPos: 0.15,
    fishSpeed: 0,
    fishTarget: 0.15,
    nextTurn: 0.4,
    inside: true,
    insideTime: 0,
    progress: MINIGAME.startProgress,
  };
}

const clamp01 = (x: number, max = 1): number => Math.min(max, Math.max(0, x));

/** Próximo destino do peixe, conforme o temperamento. */
function chooseTarget(behavior: Behavior, from: number, random: Random): number {
  const r = random();
  if (behavior === 'fundo') return r * 0.65;
  if (behavior === 'superficie') return 0.35 + r * 0.65;
  if (behavior === 'calmo') return clamp01(from + (r - 0.5) * 0.7);
  return r; // arisco: qualquer ponto
}

const escape = (s: FishingState, reason: EscapeReason): FishingState => ({ ...s, phase: 'escaped', reason });

export function stepFishing(state: FishingState, dt: number, input: FishingInput, random: Random): FishingState {
  const elapsed = state.elapsed + dt;
  const profile = FIGHT[state.species.rarity];

  if (state.phase === 'waiting') {
    if (input.pressed) return escape(state, 'early');
    return elapsed >= state.biteDelay ? { ...state, phase: 'bite', elapsed: 0 } : { ...state, elapsed };
  }
  if (state.phase === 'bite') {
    if (input.pressed) return { ...state, phase: 'reeling', elapsed: 0 };
    return elapsed > profile.hookWindow ? escape(state, 'late') : { ...state, elapsed };
  }
  if (state.phase !== 'reeling') return state;

  // Barra: acelera para cima enquanto segura, cai e quica quando solta.
  const top = 1 - state.barSize;
  let barSpeed = state.barSpeed + (input.holding ? MINIGAME.lift : -MINIGAME.gravity) * dt;
  let barPos = state.barPos + barSpeed * dt;
  if (barPos <= 0) {
    barPos = 0;
    barSpeed = barSpeed < -0.25 ? -barSpeed * MINIGAME.bounce : Math.max(0, barSpeed);
  } else if (barPos >= top) {
    barPos = top;
    barSpeed = Math.min(0, barSpeed);
  }

  // Peixe: persegue um destino que muda de tempos em tempos.
  let { fishTarget, nextTurn } = state;
  nextTurn -= dt;
  if (nextTurn <= 0) {
    fishTarget = chooseTarget(state.species.behavior, state.fishPos, random);
    nextTurn = profile.turnEvery * (0.6 + random() * 0.8);
  }
  const wanted = Math.max(-profile.fishSpeed, Math.min(profile.fishSpeed, (fishTarget - state.fishPos) * 4));
  const fishSpeed = state.fishSpeed + (wanted - state.fishSpeed) * Math.min(1, MINIGAME.fishAgility * dt);
  const fishPos = clamp01(state.fishPos + fishSpeed * dt);

  const inside = fishPos >= barPos && fishPos <= barPos + state.barSize;
  let progress = state.progress;
  if (inside) progress += profile.gain * state.gainBoost * dt;
  else if (elapsed > MINIGAME.grace) progress -= profile.loss * dt;
  progress = clamp01(progress);

  const next = {
    ...state, elapsed, barPos, barSpeed, fishPos, fishSpeed, fishTarget, nextTurn, inside, progress,
    insideTime: state.insideTime + (inside ? dt : 0),
  };
  if (progress <= 0) return escape(next, 'lost');
  if (progress >= 1) return { ...next, phase: 'caught' };
  return next;
}

export function qualityFor(insideRatio: number): Quality {
  if (insideRatio >= QUALITIES.excelente.minRatio) return 'excelente';
  return insideRatio >= QUALITIES.boa.minRatio ? 'boa' : 'normal';
}

export function catchOf(state: FishingState): Catch | null {
  if (state.phase !== 'caught') return null;
  const quality = qualityFor(state.elapsed > 0 ? state.insideTime / state.elapsed : 0);
  return { speciesId: state.species.id, quality, weightKg: state.weightKg };
}
