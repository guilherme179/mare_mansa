export type UpgradeId = 'rod' | 'reel' | 'engine' | 'hold';

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  effect: string;
  /** Ganho por nível comprado. */
  step: number;
  /** Um item por nível: preço e nível de jogador exigido. */
  tiers: readonly { cost: number; minLevel: number }[];
}

/** Melhorias de equipamento (GDD, seção 4.4). Valores provisórios. */
export const UPGRADES: readonly UpgradeDefinition[] = [
  { id: 'rod', name: 'Vara', effect: 'Barra verde maior na pesca', step: 0.03, tiers: [{ cost: 120, minLevel: 2 }, { cost: 350, minLevel: 4 }, { cost: 800, minLevel: 7 }] },
  { id: 'reel', name: 'Molinete', effect: 'Captura enche mais rápido', step: 0.12, tiers: [{ cost: 180, minLevel: 3 }, { cost: 450, minLevel: 6 }, { cost: 900, minLevel: 9 }] },
  { id: 'engine', name: 'Motor do barco', effect: 'Expedições mais curtas', step: 0.12, tiers: [{ cost: 200, minLevel: 2 }, { cost: 500, minLevel: 5 }, { cost: 1000, minLevel: 8 }] },
  { id: 'hold', name: 'Porão do barco', effect: 'Mais peixes por expedição', step: 0.34, tiers: [{ cost: 250, minLevel: 4 }, { cost: 600, minLevel: 6 }, { cost: 1200, minLevel: 9 }] },
];
