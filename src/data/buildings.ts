export interface BuildingDefinition {
  id: string;
  name: string;
  description: string;
  /** Provisório: ainda sem balanceamento. */
  cost: number;
  /** Níveis do MVP, comprimidos em 1–10 (GDD, seção 11). */
  minLevel: number;
  /** Raio ocupado, em unidades do plano da vila. */
  footprint: number;
}

/** Construções do MVP (GDD, seção 11). */
export const BUILDINGS: readonly BuildingDefinition[] = [
  { id: 'market', name: 'Mercado', description: 'Venda direta do pescado e dos produtos.', cost: 150, minLevel: 1, footprint: 3 },
  { id: 'warehouse', name: 'Armazém', description: 'Guarda peixes e produtos.', cost: 200, minLevel: 1, footprint: 3 },
  { id: 'fishmonger', name: 'Peixaria', description: 'Transforma peixe fresco em filé.', cost: 600, minLevel: 6, footprint: 2 },
  { id: 'smokehouse', name: 'Defumador', description: 'Transforma peixe fresco em defumado.', cost: 1500, minLevel: 8, footprint: 2 },
];
