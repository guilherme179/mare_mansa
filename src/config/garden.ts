/** Canteiros e fogões. Valores provisórios, medidos com `scripts/simulate.mjs`. */
export const GARDEN = {
  /** Canteiros que já vêm com a horta. */
  freePlots: 3,
  minLevel: 2,
  /** Os seguintes, em ordem: preço e nível. */
  extraPlots: [
    { cost: 80, minLevel: 2 },
    { cost: 180, minLevel: 3 },
    { cost: 350, minLevel: 4 },
    { cost: 600, minLevel: 5 },
    { cost: 1000, minLevel: 6 },
    { cost: 1700, minLevel: 8 },
    { cost: 4500, minLevel: 10 },
    { cost: 11000, minLevel: 12 },
    { cost: 24000, minLevel: 14 },
  ],
} as const;

export const MAX_PLOTS = GARDEN.freePlots + GARDEN.extraPlots.length;

export const KITCHEN = {
  freeStoves: 2,
  extraStoves: [
    { cost: 900, minLevel: 5 },
    { cost: 3500, minLevel: 9 },
    { cost: 16000, minLevel: 13 },
  ],
} as const;
