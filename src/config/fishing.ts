/** Balanceamento da pesca e das expedições. Todos os valores são provisórios. */
import type { Rarity } from '../data/fish';

export interface FightProfile {
  /** Chance relativa de fisgar. */
  weight: number;
  xp: number;
  /** Segundos para reagir à fisgada. */
  hookWindow: number;
  /** Velocidade máxima do peixe, em alturas da coluna por segundo. */
  fishSpeed: number;
  /** Segundos entre mudanças de rumo (média). */
  turnEvery: number;
  /** Captura ganha por segundo com o peixe na barra, e perdida fora dela. */
  gain: number;
  loss: number;
}

export const FIGHT: Record<Rarity, FightProfile> = {
  comum: { weight: 60, xp: 8, hookWindow: 1.2, fishSpeed: 0.35, turnEvery: 1.4, gain: 0.2, loss: 0.13 },
  incomum: { weight: 28, xp: 15, hookWindow: 1.0, fishSpeed: 0.48, turnEvery: 1.1, gain: 0.18, loss: 0.14 },
  raro: { weight: 12, xp: 30, hookWindow: 0.85, fishSpeed: 0.62, turnEvery: 0.95, gain: 0.16, loss: 0.14 },
  épico: { weight: 4, xp: 60, hookWindow: 0.75, fishSpeed: 0.75, turnEvery: 0.8, gain: 0.15, loss: 0.15 },
  lendário: { weight: 1, xp: 120, hookWindow: 0.65, fishSpeed: 0.85, turnEvery: 0.7, gain: 0.14, loss: 0.16 },
};

/** O lance: segurar dá força, soltar joga a linha. */
export const CAST = {
  /** Segundos até a vara estar pronta. Antes disso nenhum toque dá força: quem confirma algo não lança sem querer. */
  ready: 0.5,
  /** Segundos para a força ir de nada a tudo; depois ela volta, e assim por diante. */
  charge: 0.9,
  /** Segundos de voo da boia, do lance mais fraco ao mais forte. */
  flight: [0.75, 1.1],
  /** A partir desta força, o lance é caprichado e o peixe vem antes. A viagem da linha mais longa compensa a espera menor. */
  sweet: 0.82,
  sweetBite: 0.7,
} as const;

export const MINIGAME = {
  biteDelay: [1.5, 4.5],
  startProgress: 0.3,
  /** Segundos no começo em que a captura não diminui. */
  grace: 1.2,
  /** Altura da barra verde (fração da coluna); cresce com o nível. */
  barSize: 0.26,
  barPerLevel: 0.008,
  /** Aceleração da barra: segurando sobe, soltando cai. */
  lift: 2.1,
  gravity: 1.9,
  /** Fração da velocidade devolvida ao quicar no fundo. */
  bounce: 0.4,
  /** Quão rápido o peixe ajusta a própria velocidade. */
  fishAgility: 6,
} as const;

export const QUALITIES = {
  normal: { label: 'Normal', price: 1, minRatio: 0 },
  boa: { label: 'Boa', price: 1.25, minRatio: 0.65 },
  excelente: { label: 'Excelente', price: 1.5, minRatio: 0.85 },
} as const;

export type Quality = keyof typeof QUALITIES;

export const FIRST_CATCH_XP = 20;
/** XP por venda: 1 a cada tantas moedas. */
export const COINS_PER_XP = 5;

/** O barco vale pelos peixes: quem dá experiência é a pesca de verdade. Descobrir uma espécie vale igual. */
export const EXPEDITION_XP = 0.2;

export const EXPEDITIONS = [
  { id: 'curta', label: 'Volta rápida', durationMs: 60_000, catches: 3 },
  { id: 'media', label: 'Manhã no mar', durationMs: 5 * 60_000, catches: 9 },
  { id: 'longa', label: 'Dia inteiro', durationMs: 30 * 60_000, catches: 30 },
] as const;
