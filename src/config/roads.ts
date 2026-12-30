/** Piso das estradas da ilha inteira. Preços e níveis provisórios, medidos com `scripts/simulate.mjs`. */
export interface RoadTier {
  name: string;
  description: string;
  cost: number;
  minLevel: number;
  seconds: number;
  /** Quanto a mais as encomendas pagam. */
  bonus: number;
}

export const ROADS: readonly RoadTier[] = [
  { name: 'Terra batida', description: 'O chão de sempre, com marcas de carroça.', cost: 0, minLevel: 1, seconds: 0, bonus: 0 },
  { name: 'Cascalho', description: 'Pedrinha miúda com beirada de pedra.', cost: 2500, minLevel: 6, seconds: 30 * 60, bonus: 0.05 },
  { name: 'Paralelepípedo', description: 'Pedra encaixada à mão e postes de luz nas ruas.', cost: 35000, minLevel: 12, seconds: 4 * 3600, bonus: 0.1 },
  { name: 'Calçadão', description: 'Mosaico com ondas do mar e floreiras no caminho.', cost: 200000, minLevel: 16, seconds: 12 * 3600, bonus: 0.15 },
];

export const MAX_ROADS = ROADS.length;

/** Como nas reformas: é para gastar moedas, não para subir de nível. */
export const ROADS_XP_PER_COIN = 0.01;

/** Em rua boa se anda mais depressa: quanto a mais por nível de piso. */
export const ROADS_PACE = 0.08;
