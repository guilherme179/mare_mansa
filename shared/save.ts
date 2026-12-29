/**
 * Contrato de persistência compartilhado entre o frontend e a futura API Node.js.
 * Mantenha este arquivo livre de dependências de DOM, Three.js ou Node.
 */
export const SAVE_VERSION = 2;

export interface PlayerProgress {
  coins: number;
  gems: number;
  /** Experiência total acumulada; o nível é sempre derivado dela. */
  totalXp: number;
}

export interface PlacedBuilding {
  instanceId: string;
  buildingId: string;
  /** Posição no plano da vila (u = direita da tela, v = em direção à câmera). */
  u: number;
  v: number;
  rotation: number;
  level: number;
}

export interface Expedition {
  durationId: string;
  /** Timestamps em ms. Com backend, o servidor passa a ser a autoridade sobre o tempo. */
  startedAt: number;
  endsAt: number;
  /** Semente e nível fixados na partida: recarregar a página não muda o resultado. */
  seed: number;
  level: number;
}

export interface SaveData {
  version: typeof SAVE_VERSION;
  player: PlayerProgress;
  /** "especie:qualidade" -> quantidade */
  inventory: Record<string, number>;
  /** especie -> maior peso já pescado, em kg */
  discovered: Record<string, number>;
  expedition: Expedition | null;
  buildings: PlacedBuilding[];
}
