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

/** Peixes de cada mar (GDD, seções 4.1 e 4.2). Os da costa rasa são os do MVP. */
export const FISH: readonly FishSpecies[] = [
  { id: 'sardinha', behavior: 'superficie', name: 'Sardinha', region: 'costa-rasa', rarity: 'comum', basePrice: 4, minLevel: 1, weight: [0.05, 0.2] },
  { id: 'manjuba', behavior: 'calmo', name: 'Manjuba', region: 'costa-rasa', rarity: 'comum', basePrice: 5, minLevel: 1, weight: [0.02, 0.08] },
  { id: 'tainha', behavior: 'calmo', name: 'Tainha', region: 'costa-rasa', rarity: 'comum', basePrice: 9, minLevel: 1, weight: [0.5, 2.5] },
  { id: 'corvina', behavior: 'fundo', name: 'Corvina', region: 'costa-rasa', rarity: 'incomum', basePrice: 14, minLevel: 2, weight: [0.6, 3] },
  { id: 'robalo', behavior: 'arisco', name: 'Robalo', region: 'costa-rasa', rarity: 'incomum', basePrice: 18, minLevel: 3, weight: [1, 6] },
  { id: 'pescada', behavior: 'calmo', name: 'Pescada', region: 'costa-rasa', rarity: 'incomum', basePrice: 24, minLevel: 5, weight: [0.8, 4] },
  { id: 'garoupa', behavior: 'fundo', name: 'Garoupa', region: 'costa-rasa', rarity: 'raro', basePrice: 55, minLevel: 7, weight: [2, 12] },
  { id: 'linguado', behavior: 'fundo', name: 'Linguado', region: 'costa-rasa', rarity: 'raro', basePrice: 32, minLevel: 4, weight: [0.8, 5] },
  { id: 'sargentinho', behavior: 'arisco', name: 'Sargentinho', region: 'recife', rarity: 'comum', basePrice: 15, minLevel: 8, weight: [0.1, 0.4] },
  { id: 'budiao', behavior: 'calmo', name: 'Budião azul', region: 'recife', rarity: 'comum', basePrice: 22, minLevel: 8, weight: [0.8, 4] },
  { id: 'cirurgiao', behavior: 'superficie', name: 'Cirurgião', region: 'recife', rarity: 'incomum', basePrice: 34, minLevel: 8, weight: [0.3, 1.2] },
  { id: 'frade', behavior: 'calmo', name: 'Peixe frade', region: 'recife', rarity: 'raro', basePrice: 70, minLevel: 9, weight: [0.6, 2.5] },
  { id: 'mero', behavior: 'fundo', name: 'Mero', region: 'recife', rarity: 'épico', basePrice: 260, minLevel: 10, weight: [40, 250] },
  { id: 'batata', behavior: 'fundo', name: 'Peixe batata', region: 'aguas-profundas', rarity: 'comum', basePrice: 30, minLevel: 11, weight: [1, 5] },
  { id: 'namorado', behavior: 'fundo', name: 'Namorado', region: 'aguas-profundas', rarity: 'comum', basePrice: 38, minLevel: 11, weight: [2, 9] },
  { id: 'cherne', behavior: 'fundo', name: 'Cherne', region: 'aguas-profundas', rarity: 'incomum', basePrice: 58, minLevel: 11, weight: [5, 30] },
  { id: 'tamboril', behavior: 'fundo', name: 'Tamboril', region: 'aguas-profundas', rarity: 'raro', basePrice: 115, minLevel: 12, weight: [3, 18] },
  { id: 'regaleco', behavior: 'calmo', name: 'Peixe remo', region: 'aguas-profundas', rarity: 'épico', basePrice: 420, minLevel: 13, weight: [60, 270] },
  { id: 'bonito', behavior: 'superficie', name: 'Bonito', region: 'mar-aberto', rarity: 'comum', basePrice: 42, minLevel: 14, weight: [2, 12] },
  { id: 'cavala', behavior: 'arisco', name: 'Cavala', region: 'mar-aberto', rarity: 'comum', basePrice: 48, minLevel: 14, weight: [1, 8] },
  { id: 'dourado', behavior: 'superficie', name: 'Dourado do mar', region: 'mar-aberto', rarity: 'incomum', basePrice: 78, minLevel: 14, weight: [4, 25] },
  { id: 'atum', behavior: 'arisco', name: 'Atum', region: 'mar-aberto', rarity: 'raro', basePrice: 160, minLevel: 15, weight: [20, 180] },
  { id: 'agulhao', behavior: 'arisco', name: 'Agulhão', region: 'mar-aberto', rarity: 'épico', basePrice: 600, minLevel: 16, weight: [30, 300] },
  { id: 'peixe-lua', behavior: 'calmo', name: 'Peixe-lua', region: 'mar-aberto', rarity: 'lendário', basePrice: 1500, minLevel: 16, weight: [200, 1000] },
  { id: 'xareu', behavior: 'arisco', name: 'Xaréu', region: 'ilha-tropical', rarity: 'comum', basePrice: 56, minLevel: 17, weight: [2, 14] },
  { id: 'papagaio', behavior: 'calmo', name: 'Peixe papagaio', region: 'ilha-tropical', rarity: 'comum', basePrice: 62, minLevel: 17, weight: [1, 6] },
  { id: 'voador', behavior: 'superficie', name: 'Peixe voador', region: 'ilha-tropical', rarity: 'incomum', basePrice: 95, minLevel: 17, weight: [0.2, 0.9] },
  { id: 'galo', behavior: 'calmo', name: 'Peixe galo', region: 'ilha-tropical', rarity: 'raro', basePrice: 200, minLevel: 18, weight: [0.6, 3] },
  { id: 'arraia', behavior: 'fundo', name: 'Arraia pintada', region: 'ilha-tropical', rarity: 'épico', basePrice: 750, minLevel: 19, weight: [20, 160] },
  { id: 'rei-da-mare', behavior: 'arisco', name: 'Rei da Maré', region: 'ilha-tropical', rarity: 'lendário', basePrice: 3000, minLevel: 20, weight: [50, 120] },
];
