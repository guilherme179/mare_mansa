/** Minigame de pesca como máquina de estados pura: lance -> espera -> fisgada -> briga -> fim. */
import { CAST, FIGHT, MINIGAME, QUALITIES, type Quality } from '../config/fishing';
import type { Behavior, FishSpecies } from '../data/fish';
import type { Catch, Random } from './catch';

export type Phase = 'casting' | 'waiting' | 'bite' | 'reeling' | 'caught' | 'escaped';
export type EscapeReason = 'early' | 'late' | 'lost';

/** Antes do lance: a caminho do lugar, ou com a vara na mão. O peixe ainda não foi sorteado. */
export interface AimState {
  phase: 'travel' | 'aiming';
  elapsed: number;
  /** Segurando para dar força. */
  charging: boolean;
  /** 0 a 1. */
  power: number;
}

export const startAim = (phase: AimState['phase'] = 'aiming'): AimState => ({ phase, elapsed: 0, charging: false, power: 0 });

/** A vara já subiu e um toque dá força. */
export const canCharge = (state: AimState): boolean => state.phase === 'aiming' && (state.charging || state.elapsed >= CAST.ready);

/** A força sobe até o máximo e volta, enquanto se segura. `thrown` diz que a linha saiu neste passo. */
export function stepAim(state: AimState, dt: number, { pressed, holding }: FishingInput): { state: AimState; thrown: boolean } {
  if (!canCharge(state)) return { state: { ...state, elapsed: state.elapsed + dt }, thrown: false };
  if (!state.charging) {
    if (!pressed) return { state: { ...state, elapsed: state.elapsed + dt }, thrown: false };
    // Toque rápido demais para virar força: um lance curto.
    return { state: { ...state, elapsed: 0, charging: true, power: 0 }, thrown: !holding };
  }
  if (!holding) return { state, thrown: true };
  const elapsed = state.elapsed + dt;
  return { state: { ...state, elapsed, power: 1 - Math.abs(1 - ((elapsed / CAST.charge) % 2)) }, thrown: false };
}

export type AnglingState = AimState | FishingState;
export const isAim = (state: AnglingState): state is AimState => state.phase === 'travel' || state.phase === 'aiming';

export interface FishingState {
  phase: Phase;
  species: FishSpecies;
  weightKg: number;
  /** Tempo na fase atual, em segundos. */
  elapsed: number;
  biteDelay: number;
  /** Força do lance, de 0 a 1, e quanto a linha fica no ar. */
  power: number;
  flight: number;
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
  weightKg: number,
  random: Random,
  level = 1,
  gear: Gear = { barBonus: 0, gainBonus: 0 },
  power = 0,
): FishingState {
  const [min, max] = MINIGAME.biteDelay;
  return {
    phase: 'casting',
    species,
    weightKg,
    elapsed: 0,
    biteDelay: (min + random() * (max - min)) * (gear.biteFactor ?? 1) * (power >= CAST.sweet ? CAST.sweetBite : 1),
    power,
    flight: CAST.flight[0] + (CAST.flight[1] - CAST.flight[0]) * power,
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

  if (state.phase === 'casting') return elapsed >= state.flight ? { ...state, phase: 'waiting', elapsed: 0 } : { ...state, elapsed };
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
