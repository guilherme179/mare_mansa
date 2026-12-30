import type { RegionId } from '../data/fish';

export interface SeaDefinition {
  id: RegionId;
  name: string;
  description: string;
  minLevel: number;
  /** Preço da carta náutica. */
  cost: number;
  /** Quanto a viagem alonga as expedições. */
  travel: number;
}

/** Mares onde se pesca. Cada um tem a própria carta náutica e os próprios peixes (GDD, seção 4.2). */
export const SEAS: readonly SeaDefinition[] = [
  { id: 'costa-rasa', name: 'Costa rasa', description: 'A água mansa em volta do cais.', minLevel: 1, cost: 0, travel: 1 },
  { id: 'recife', name: 'Recife dos corais', description: 'Um jardim colorido debaixo da água clara.', minLevel: 8, cost: 3000, travel: 1.2 },
  { id: 'aguas-profundas', name: 'Águas profundas', description: 'Mar escuro e calado, cheio de peixe grande.', minLevel: 11, cost: 18000, travel: 1.4 },
  { id: 'mar-aberto', name: 'Mar aberto', description: 'Só céu, onda e quem gosta de nadar depressa.', minLevel: 14, cost: 60000, travel: 1.6 },
  { id: 'ilha-tropical', name: 'Ilha do Sossego', description: 'Uma ilhota sem nome no mapa. Dizem que mora uma lenda ali.', minLevel: 17, cost: 150000, travel: 1.8 },
];

/** XP por moeda ao comprar uma carta náutica. */
export const SEA_XP_PER_COIN = 0.02;
