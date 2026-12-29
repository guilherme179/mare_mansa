export type BuildingId = 'market' | 'warehouse' | 'fishmonger' | 'smokehouse';

export interface BuildingDefinition {
  id: BuildingId;
  name: string;
  description: string;
  /** Custo e tempo de obra provisórios, sem balanceamento. */
  cost: number;
  buildSeconds: number;
  /** Níveis do MVP, comprimidos em 1–10 (GDD, seção 11). */
  minLevel: number;
}

/** Construções do MVP (GDD, seção 11). */
export const BUILDINGS: readonly BuildingDefinition[] = [
  { id: 'market', name: 'Mercado', description: 'Recebe encomendas dos moradores.', cost: 150, buildSeconds: 30, minLevel: 1 },
  { id: 'warehouse', name: 'Armazém', description: 'Aumenta muito o espaço do estoque.', cost: 300, buildSeconds: 60, minLevel: 1 },
  { id: 'fishmonger', name: 'Peixaria', description: 'Transforma peixe fresco em filé.', cost: 500, buildSeconds: 120, minLevel: 6 },
  { id: 'smokehouse', name: 'Defumador', description: 'Transforma peixe fresco em defumado.', cost: 1200, buildSeconds: 180, minLevel: 8 },
];
