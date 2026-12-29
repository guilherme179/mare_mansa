import type { BuildingId } from '../data/buildings';

/** Reformas: preço, nível de jogador e duração. Valores provisórios, medidos com `scripts/simulate.mjs`. */
export const MAX_BUILDING_LEVEL = 4;

/** Duração da reforma que leva ao nível 2, 3 e 4. */
export const RENOVATION_SECONDS = [10 * 60, 2 * 3600, 8 * 3600] as const;

/** Bem menos que na obra: reforma é para gastar moedas, não para subir de nível. */
export const RENOVATION_XP_PER_COIN = 0.01;

export interface Tier {
  cost: number;
  minLevel: number;
}

export const RENOVATIONS: Record<BuildingId, readonly [Tier, Tier, Tier]> = {
  market: [{ cost: 800, minLevel: 4 }, { cost: 7000, minLevel: 9 }, { cost: 45000, minLevel: 12 }],
  warehouse: [{ cost: 900, minLevel: 5 }, { cost: 8000, minLevel: 9 }, { cost: 50000, minLevel: 13 }],
  cottage: [{ cost: 1000, minLevel: 5 }, { cost: 8000, minLevel: 9 }, { cost: 45000, minLevel: 12 }],
  kitchen: [{ cost: 1500, minLevel: 6 }, { cost: 11000, minLevel: 10 }, { cost: 65000, minLevel: 13 }],
  oysters: [{ cost: 1800, minLevel: 7 }, { cost: 12000, minLevel: 10 }, { cost: 70000, minLevel: 14 }],
  fishmonger: [{ cost: 2200, minLevel: 8 }, { cost: 14000, minLevel: 11 }, { cost: 80000, minLevel: 14 }],
  inn: [{ cost: 3500, minLevel: 8 }, { cost: 20000, minLevel: 11 }, { cost: 110000, minLevel: 15 }],
  smokehouse: [{ cost: 3500, minLevel: 10 }, { cost: 21000, minLevel: 12 }, { cost: 120000, minLevel: 15 }],
};

/** O que cada nível entrega, do 1 ao 4. */
export const ORDER_SLOTS = [3, 4, 5, 6] as const;
export const WAREHOUSE_CAPACITY = [90, 150, 240, 400] as const;
export const BATCH_SIZES = [5, 8, 12, 20] as const;
/** Fração do tempo de preparo na Cozinha. */
export const COOK_TIME = [1, 0.85, 0.7, 0.55] as const;
export const INCOME_FACTOR = [1, 1.3, 1.6, 2] as const;
/** Horas a mais que o cofre aguenta sem visita. */
export const EXTRA_INCOME_HOURS = [0, 1, 2, 4] as const;
