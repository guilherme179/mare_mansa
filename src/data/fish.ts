export type Rarity = 'comum' | 'incomum' | 'raro' | 'épico' | 'lendário';
export type RegionId = 'costa-rasa' | 'recife' | 'aguas-profundas' | 'mar-aberto' | 'ilha-tropical';

/** Jeito de nadar no minigame. */
export type Behavior = 'calmo' | 'arisco' | 'fundo' | 'superficie';

export interface FishSpecies {
  behavior: Behavior;
  id: string;
  name: string;
  region: RegionId;
  rarity: Rarity;
  /** Provisório: ainda sem balanceamento. */
  basePrice: number;
  minLevel: number;
  /** Faixa de peso em kg. */
  weight: readonly [number, number];
}

/** MVP: cinco a oito espécies em uma única região (GDD, seção 11). Lista proposta. */
export const FISH: readonly FishSpecies[] = [
  { id: 'sardinha', behavior: 'superficie', name: 'Sardinha', region: 'costa-rasa', rarity: 'comum', basePrice: 4, minLevel: 1, weight: [0.05, 0.2] },
  { id: 'manjuba', behavior: 'calmo', name: 'Manjuba', region: 'costa-rasa', rarity: 'comum', basePrice: 5, minLevel: 1, weight: [0.02, 0.08] },
  { id: 'tainha', behavior: 'calmo', name: 'Tainha', region: 'costa-rasa', rarity: 'comum', basePrice: 9, minLevel: 1, weight: [0.5, 2.5] },
  { id: 'corvina', behavior: 'fundo', name: 'Corvina', region: 'costa-rasa', rarity: 'incomum', basePrice: 14, minLevel: 2, weight: [0.6, 3] },
  { id: 'robalo', behavior: 'arisco', name: 'Robalo', region: 'costa-rasa', rarity: 'incomum', basePrice: 18, minLevel: 3, weight: [1, 6] },
  { id: 'pescada', behavior: 'calmo', name: 'Pescada', region: 'costa-rasa', rarity: 'incomum', basePrice: 24, minLevel: 5, weight: [0.8, 4] },
  { id: 'garoupa', behavior: 'fundo', name: 'Garoupa', region: 'costa-rasa', rarity: 'raro', basePrice: 55, minLevel: 7, weight: [2, 12] },
  { id: 'linguado', behavior: 'fundo', name: 'Linguado', region: 'costa-rasa', rarity: 'raro', basePrice: 32, minLevel: 4, weight: [0.8, 5] },
];
