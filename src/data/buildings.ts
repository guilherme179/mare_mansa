export type BuildingId = 'market' | 'warehouse' | 'fishmonger' | 'smokehouse' | 'kitchen' | 'cottage' | 'oysters' | 'inn' | 'kiosk' | 'shipyard' | 'apiary' | 'observatory';

export interface BuildingDefinition {
  id: BuildingId;
  name: string;
  description: string;
  /** Custo e tempo de obra provisórios, sem balanceamento. */
  cost: number;
  buildSeconds: number;
  minLevel: number;
  /** Renda passiva: acumula até completar `hoursCap` horas e então para. Enfeites contam por tipo, até `maxDecorations`. */
  income?: { perHour: number; hoursCap: number; perDecoration?: number; maxDecorations?: number };
}

/** As do MVP (GDD, seção 11) vão até o nível 10; as outras vêm com as áreas novas. */
export const BUILDINGS: readonly BuildingDefinition[] = [
  { id: 'market', name: 'Mercado', description: 'Recebe encomendas dos moradores.', cost: 150, buildSeconds: 30, minLevel: 1 },
  { id: 'warehouse', name: 'Armazém', description: 'Aumenta muito o espaço do estoque.', cost: 300, buildSeconds: 60, minLevel: 1 },
  { id: 'kitchen', name: 'Cozinha', description: 'Junta o peixe com a horta e faz pratos.', cost: 350, buildSeconds: 60, minLevel: 3 },
  { id: 'fishmonger', name: 'Peixaria', description: 'Transforma peixe fresco em filé.', cost: 500, buildSeconds: 120, minLevel: 6 },
  { id: 'smokehouse', name: 'Defumador', description: 'Transforma peixe fresco em defumado.', cost: 1200, buildSeconds: 180, minLevel: 8 },
  { id: 'cottage', name: 'Casa de Pescador', description: 'Um morador novo se muda e paga aluguel.', cost: 400, buildSeconds: 60, minLevel: 2, income: { perHour: 40, hoursCap: 4 } },
  { id: 'oysters', name: 'Viveiro de Ostras', description: 'As ostras crescem devagar e você passa para colher.', cost: 900, buildSeconds: 120, minLevel: 4, income: { perHour: 70, hoursCap: 8 } },
  { id: 'inn', name: 'Pousada', description: 'Recebe turistas. Enfeites variados atraem mais gente, até 10 tipos.', cost: 2000, buildSeconds: 180, minLevel: 6, income: { perHour: 90, hoursCap: 6, perDecoration: 20, maxDecorations: 10 } },
  { id: 'kiosk', name: 'Quiosque da Praia', description: 'Água de coco e petisco para quem vem tomar sol.', cost: 24000, buildSeconds: 30 * 60, minLevel: 11, income: { perHour: 240, hoursCap: 6 } },
  { id: 'shipyard', name: 'Estaleiro', description: 'Cuida do barco: as expedições trazem mais e voltam antes.', cost: 45000, buildSeconds: 3600, minLevel: 12 },
  { id: 'apiary', name: 'Apiário', description: 'As abelhas fazem mel para as receitas mais caras.', cost: 70000, buildSeconds: 3600, minLevel: 13 },
  { id: 'observatory', name: 'Observatório', description: 'De olho nas marés: peixes raros mordem mais.', cost: 150000, buildSeconds: 2 * 3600, minLevel: 17 },
];
