import type { RegionId } from './fish';

/** Como o peixe chega até a isca. */
export type Approach =
  /** Vem com o cardume, e um deles sai para provar. */
  | 'cardume'
  /** Dá voltas em torno da isca antes de decidir. */
  | 'ronda'
  /** Sobe devagar, como uma sombra que cresce. */
  | 'fundo'
  /** Passa direto, faz a curva e volta depressa. */
  | 'flecha'
  /** Ziguezagueia sem pressa. */
  | 'passeio';

export type Mark =
  | { kind: 'bars'; color: number; at: readonly number[]; width: number }
  | { kind: 'spots'; color: number; size: number }
  /** Faixa ao longo do corpo, na altura `at` (0 no dorso, 1 na barriga). */
  | { kind: 'stripe'; color: number; at: number; width: number };

/**
 * Molde de peixe em 3D. Não há um para cada espécie: as parecidas dividem o mesmo molde, e o
 * retrato fiel aparece no cartão da captura. Medidas em frações do comprimento.
 */
export interface FishPattern {
  id: string;
  region: RegionId;
  species: readonly string[];
  approach: Approach;
  /** Comprimento na cena, em metros. Exagerado de propósito: precisa ser visto de longe. */
  length: number;
  /** Do focinho ao rabo: [posição, altura acima do eixo, abaixo dele, meia largura]. */
  body: readonly (readonly [number, number, number, number])[];
  back: number;
  belly: number;
  fin: number;
  /** Onde o dorso vira barriga, de 0 a 1. */
  bellyFrom?: number;
  marks?: readonly Mark[];
  tail: 'forked' | 'round' | 'moon' | 'whip' | 'none';
  tailSize?: number;
  /** Contorno das barbatanas de cima e de baixo: [posição, altura além do corpo]. */
  dorsal?: readonly (readonly [number, number])[];
  anal?: readonly (readonly [number, number])[];
  /** Tamanho da barbatana do peito; no peixe voador, vira asa. */
  pectoral?: number;
  extra?: 'bill' | 'lure' | 'crown';
}

const SLIM = [[0, 0.01, 0.01, 0.01], [0.06, 0.05, 0.05, 0.035], [0.22, 0.1, 0.1, 0.065], [0.45, 0.11, 0.12, 0.07], [0.7, 0.07, 0.08, 0.045], [0.9, 0.03, 0.03, 0.018], [1, 0.03, 0.03, 0.01]] as const;
const STOUT = [[0, 0.03, 0.04, 0.03], [0.07, 0.09, 0.1, 0.075], [0.25, 0.18, 0.16, 0.115], [0.48, 0.18, 0.17, 0.11], [0.72, 0.11, 0.11, 0.065], [0.9, 0.055, 0.055, 0.028], [1, 0.055, 0.055, 0.012]] as const;
const TALL = [[0, 0.02, 0.02, 0.015], [0.08, 0.1, 0.09, 0.05], [0.28, 0.25, 0.23, 0.08], [0.52, 0.28, 0.27, 0.075], [0.76, 0.16, 0.16, 0.045], [0.92, 0.05, 0.05, 0.02], [1, 0.05, 0.05, 0.01]] as const;
const SWIFT = [[0, 0.01, 0.01, 0.01], [0.1, 0.075, 0.075, 0.065], [0.32, 0.135, 0.135, 0.105], [0.55, 0.115, 0.12, 0.09], [0.8, 0.045, 0.05, 0.04], [0.94, 0.016, 0.016, 0.02], [1, 0.016, 0.016, 0.01]] as const;
const FLAT = [[0, 0.015, 0.015, 0.02], [0.12, 0.04, 0.03, 0.16], [0.4, 0.06, 0.035, 0.27], [0.65, 0.05, 0.03, 0.22], [0.88, 0.025, 0.02, 0.07], [1, 0.02, 0.02, 0.03]] as const;
const FIN = [[0.24, 0], [0.32, 0.07], [0.5, 0.06], [0.68, 0.05], [0.78, 0]] as const;
const SAIL = [[0.18, 0], [0.24, 0.12], [0.36, 0.16], [0.56, 0.09], [0.78, 0.05], [0.86, 0]] as const;
const KEEL = [[0.6, 0], [0.66, 0.07], [0.78, 0.03], [0.84, 0]] as const;

export const FISH_PATTERNS: readonly FishPattern[] = [
  // Costa rasa: o cardume de prata, os fortes de beira de cais e o chato que sai da areia.
  { id: 'prata', region: 'costa-rasa', species: ['sardinha', 'manjuba', 'tainha', 'pescada'], approach: 'cardume', length: 0.95, body: SLIM, back: 0x4d8fb0, belly: 0xeef6f6, fin: 0x86adbd, bellyFrom: 0.42, marks: [{ kind: 'stripe', color: 0xcfe9ef, at: 0.4, width: 0.05 }], tail: 'forked', dorsal: [[0.38, 0], [0.42, 0.08], [0.56, 0.02], [0.58, 0]], anal: KEEL, pectoral: 0.1 },
  { id: 'cais', region: 'costa-rasa', species: ['corvina', 'robalo', 'garoupa'], approach: 'ronda', length: 1.3, body: STOUT, back: 0x9a7a48, belly: 0xf0deb4, fin: 0xc2873f, bellyFrom: 0.6, marks: [{ kind: 'bars', color: 0x75592f, at: [0.3, 0.48, 0.66], width: 0.05 }], tail: 'round', dorsal: SAIL, anal: KEEL, pectoral: 0.15 },
  { id: 'areia', region: 'costa-rasa', species: ['linguado'], approach: 'fundo', length: 1.25, body: FLAT, back: 0xb99a63, belly: 0xf3e6c8, fin: 0xa3844f, bellyFrom: 0.7, marks: [{ kind: 'spots', color: 0x7d6238, size: 0.09 }], tail: 'round', tailSize: 0.8 },

  // Recife: os altos e listrados, o budião azul e o mero.
  { id: 'coral', region: 'recife', species: ['sargentinho', 'cirurgiao', 'frade'], approach: 'ronda', length: 0.95, body: TALL, back: 0xf7c93f, belly: 0xfff3c0, fin: 0x3f7fd0, bellyFrom: 0.62, marks: [{ kind: 'bars', color: 0x2c3f63, at: [0.24, 0.42, 0.6, 0.78], width: 0.045 }], tail: 'forked', dorsal: SAIL, anal: [[0.42, 0], [0.5, 0.1], [0.74, 0.06], [0.84, 0]], pectoral: 0.13 },
  { id: 'budiao', region: 'recife', species: ['budiao'], approach: 'passeio', length: 1.2, body: STOUT, back: 0x2f78d6, belly: 0x79d2ee, fin: 0xf2a13e, bellyFrom: 0.66, marks: [{ kind: 'stripe', color: 0x5fe0d0, at: 0.36, width: 0.06 }], tail: 'forked', dorsal: FIN, anal: KEEL, pectoral: 0.16 },
  { id: 'mero', region: 'recife', species: ['mero'], approach: 'fundo', length: 2.2, body: STOUT, back: 0x8f7a48, belly: 0xe3d09a, fin: 0x75602f, bellyFrom: 0.7, marks: [{ kind: 'spots', color: 0x4d3b1c, size: 0.06 }], tail: 'round', dorsal: SAIL, anal: KEEL, pectoral: 0.2 },

  // Águas profundas: vermelhos do fundo, o tamboril com a luzinha e a fita comprida.
  { id: 'fundura', region: 'aguas-profundas', species: ['batata', 'namorado', 'cherne'], approach: 'fundo', length: 1.45, body: STOUT, back: 0xc0564a, belly: 0xf6cdb6, fin: 0xe08a4a, bellyFrom: 0.58, marks: [{ kind: 'spots', color: 0xf7e3cf, size: 0.05 }], tail: 'forked', dorsal: SAIL, anal: KEEL, pectoral: 0.15 },
  { id: 'lanterna', region: 'aguas-profundas', species: ['tamboril'], approach: 'fundo', length: 1.4, body: [[0, 0.06, 0.08, 0.14], [0.1, 0.16, 0.14, 0.22], [0.32, 0.2, 0.17, 0.23], [0.58, 0.13, 0.11, 0.13], [0.86, 0.05, 0.05, 0.05], [1, 0.05, 0.05, 0.02]], back: 0x5b4a78, belly: 0x9c86b4, fin: 0x483a63, bellyFrom: 0.72, tail: 'round', dorsal: FIN, pectoral: 0.17, extra: 'lure' },
  { id: 'fita', region: 'aguas-profundas', species: ['regaleco'], approach: 'passeio', length: 3.4, body: [[0, 0.015, 0.02, 0.01], [0.05, 0.05, 0.045, 0.018], [0.2, 0.055, 0.05, 0.02], [0.6, 0.045, 0.04, 0.016], [0.9, 0.02, 0.02, 0.008], [1, 0.006, 0.006, 0.004]], back: 0xaecbe0, belly: 0xeaf5fb, fin: 0xf0574e, bellyFrom: 0.5, marks: [{ kind: 'bars', color: 0x5e88ab, at: [0.16, 0.28, 0.4, 0.52, 0.64], width: 0.015 }], tail: 'none', dorsal: [[0.02, 0], [0.04, 0.09], [0.1, 0.035], [0.6, 0.03], [0.96, 0]] },

  // Mar aberto: os velozes, o dourado, o bico comprido e a lua.
  { id: 'veloz', region: 'mar-aberto', species: ['bonito', 'cavala', 'atum'], approach: 'flecha', length: 1.6, body: SWIFT, back: 0x23508f, belly: 0xe9f2f5, fin: 0xf1c23c, bellyFrom: 0.5, marks: [{ kind: 'stripe', color: 0x8fb6d6, at: 0.46, width: 0.05 }], tail: 'moon', dorsal: [[0.3, 0], [0.35, 0.1], [0.44, 0.02], [0.54, 0.09], [0.62, 0]], anal: KEEL, pectoral: 0.17 },
  { id: 'dourado', region: 'mar-aberto', species: ['dourado'], approach: 'flecha', length: 1.7, body: [[0, 0.05, 0.03, 0.02], [0.05, 0.13, 0.08, 0.05], [0.2, 0.16, 0.11, 0.07], [0.5, 0.11, 0.1, 0.055], [0.8, 0.05, 0.05, 0.028], [0.93, 0.022, 0.022, 0.015], [1, 0.022, 0.022, 0.01]], back: 0x2fae8c, belly: 0xffd84a, fin: 0x2b86c9, bellyFrom: 0.42, marks: [{ kind: 'spots', color: 0x2b86c9, size: 0.045 }], tail: 'moon', dorsal: [[0.08, 0], [0.14, 0.1], [0.5, 0.07], [0.86, 0.02], [0.9, 0]], anal: KEEL, pectoral: 0.14 },
  { id: 'bico', region: 'mar-aberto', species: ['agulhao'], approach: 'flecha', length: 2.5, body: SWIFT, back: 0x1f3f8a, belly: 0xdfe9f2, fin: 0x2f61c4, bellyFrom: 0.48, marks: [{ kind: 'bars', color: 0x6fa6e6, at: [0.35, 0.46, 0.57, 0.68], width: 0.018 }], tail: 'moon', dorsal: [[0.16, 0], [0.22, 0.2], [0.4, 0.15], [0.62, 0.06], [0.72, 0]], anal: KEEL, pectoral: 0.15, extra: 'bill' },
  { id: 'lua', region: 'mar-aberto', species: ['peixe-lua'], approach: 'passeio', length: 1.9, body: [[0, 0.04, 0.05, 0.03], [0.1, 0.2, 0.2, 0.1], [0.35, 0.37, 0.37, 0.14], [0.65, 0.4, 0.4, 0.12], [0.9, 0.34, 0.34, 0.05], [1, 0.26, 0.26, 0.015]], back: 0x8b9fb0, belly: 0xe4ecf0, fin: 0x74899c, bellyFrom: 0.55, marks: [{ kind: 'spots', color: 0xb8c7d2, size: 0.08 }], tail: 'none', dorsal: [[0.66, 0], [0.76, 0.42], [0.88, 0.36], [0.94, 0]], anal: [[0.66, 0], [0.76, 0.42], [0.88, 0.36], [0.94, 0]], pectoral: 0.1 },

  // Ilha do Sossego: o xaréu, o papagaio, o voador, a arraia e a lenda.
  { id: 'xareu', region: 'ilha-tropical', species: ['xareu', 'galo'], approach: 'flecha', length: 1.3, body: TALL, back: 0x5f9fb4, belly: 0xf2f6ee, fin: 0xf0c640, bellyFrom: 0.42, tail: 'moon', dorsal: [[0.42, 0], [0.48, 0.13], [0.6, 0.03], [0.86, 0]], anal: [[0.42, 0], [0.48, 0.13], [0.6, 0.03], [0.86, 0]], pectoral: 0.18 },
  { id: 'papagaio', region: 'ilha-tropical', species: ['papagaio'], approach: 'ronda', length: 1.25, body: STOUT, back: 0x22b59a, belly: 0xff9fb0, fin: 0xff7f6a, bellyFrom: 0.56, marks: [{ kind: 'stripe', color: 0xffe27a, at: 0.5, width: 0.05 }], tail: 'round', dorsal: FIN, anal: KEEL, pectoral: 0.17 },
  { id: 'voador', region: 'ilha-tropical', species: ['voador'], approach: 'cardume', length: 1, body: SLIM, back: 0x3a63c2, belly: 0xeef4fb, fin: 0x8fc6f0, bellyFrom: 0.46, tail: 'forked', anal: KEEL, pectoral: 0.42 },
  { id: 'arraia', region: 'ilha-tropical', species: ['arraia'], approach: 'passeio', length: 1.9, body: [[0, 0.01, 0.01, 0.03], [0.1, 0.045, 0.03, 0.17], [0.3, 0.07, 0.035, 0.52], [0.48, 0.05, 0.03, 0.36], [0.66, 0.025, 0.02, 0.09], [1, 0.012, 0.012, 0.012]], back: 0x2f4668, belly: 0xf1efe6, fin: 0x2f4668, bellyFrom: 0.75, marks: [{ kind: 'spots', color: 0xf3f0e2, size: 0.05 }], tail: 'whip' },
  { id: 'rei', region: 'ilha-tropical', species: ['rei-da-mare'], approach: 'ronda', length: 2.3, body: STOUT, back: 0xf0a51f, belly: 0xfff0b0, fin: 0xe2503f, bellyFrom: 0.5, marks: [{ kind: 'stripe', color: 0xfffadd, at: 0.38, width: 0.06 }], tail: 'moon', tailSize: 1.35, dorsal: SAIL, anal: KEEL, pectoral: 0.24, extra: 'crown' },
];

/** O molde de uma espécie. Todas têm um; o teste garante. */
export const patternOf = (speciesId: string): FishPattern => FISH_PATTERNS.find((p) => p.species.includes(speciesId)) ?? FISH_PATTERNS[0]!;
