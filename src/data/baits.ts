export interface BaitDefinition {
  id: 'minhoca' | 'camarao' | 'especial';
  name: string;
  effect: string;
  cost: number;
  pack: number;
  minLevel: number;
  /** Multiplica a espera pela fisgada. */
  biteFactor: number;
  /** Multiplica a chance de peixes que não são comuns. */
  rareBoost: number;
  barBonus: number;
}

export const BAITS: readonly BaitDefinition[] = [
  { id: 'minhoca', name: 'Minhoca', effect: 'O peixe morde na metade do tempo', cost: 20, pack: 10, minLevel: 1, biteFactor: 0.5, rareBoost: 1, barBonus: 0 },
  { id: 'camarao', name: 'Camarão', effect: 'Dobra a chance de peixes melhores', cost: 60, pack: 10, minLevel: 3, biteFactor: 0.8, rareBoost: 2, barBonus: 0 },
  { id: 'especial', name: 'Isca do Nico', effect: 'Triplica a chance de raros e aumenta a barra', cost: 120, pack: 5, minLevel: 5, biteFactor: 0.8, rareBoost: 3, barBonus: 0.03 },
];

export const ROD_NAMES = ['Vara de bambu', 'Vara de fibra', 'Vara de carbono', 'Vara do mestre'] as const;
export const REEL_NAMES = ['Carretel simples', 'Molinete leve', 'Molinete duplo', 'Molinete do mestre'] as const;
