/**
 * Contrato de persistência compartilhado entre o frontend e a futura API Node.js.
 * Mantenha este arquivo livre de dependências de DOM, Three.js ou Node.
 */
export const SAVE_VERSION = 13;

export interface PlayerProgress {
  coins: number;
  gems: number;
  /** Experiência total acumulada; o nível é sempre derivado dela. */
  totalXp: number;
}

/** Produção em andamento. O resultado fica definido no início. */
export interface Job {
  /** Chave do item que será entregue. */
  output: string;
  quantity: number;
  endsAt: number;
}

export interface PlacedBuilding {
  buildingId: string;
  /** Terreno predefinido (ver config do mapa). */
  lotId: string;
  /** Fim da obra, em ms. */
  readyAt: number;
  job: Job | null;
  /** Última coleta da renda, em ms. Ausente enquanto nada foi recolhido. */
  collectedAt?: number;
  /** Nível da construção, já contando a reforma em andamento. Ausente no nível 1. */
  level?: number;
  /** Fim da última reforma, em ms. Antes disso vale o nível anterior. */
  upgradedAt?: number;
}

/** Forma usada nos pedidos de colheitas e pratos. */
export const PANTRY_FORM = 'despensa';

export interface OrderLine {
  /** Espécie do peixe; com a forma `PANTRY_FORM`, o id da planta ou do prato. */
  speciesId: string;
  form: string;
  quantity: number;
}

export interface Order {
  /** Número sequencial: o conteúdo do pedido é derivado dele. */
  id: number;
  customerId: string;
  lines: OrderLine[];
  /** Antes disso o pedido ainda não chegou. */
  availableAt: number;
}

export interface Expedition {
  durationId: string;
  /** Timestamps em ms. Com backend, o servidor passa a ser a autoridade sobre o tempo. */
  startedAt: number;
  endsAt: number;
  /** Semente e nível fixados na partida: recarregar a página não muda o resultado. */
  seed: number;
  level: number;
  /** Peixes que o barco trará, fixado na partida. */
  catches: number;
  /** Mar de destino. */
  region: string;
}

/** Linha na água: o peixe já está definido, falta tirá-lo de lá. */
export interface FishingLine {
  speciesId: string;
  weightKg: number;
  /** Antes disso ninguém conseguiria ter pescado. */
  readyAt: number;
}

/** Participação em uma festa do calendário. */
export interface FestivalEntry {
  /** Ano em que esta edição começou. */
  edition: number;
  lines: OrderLine[];
  /** Pedidos já entregues, na ordem de `lines`. */
  done: boolean[];
  /** Edições completas: cada uma deu um enfeite. */
  gifts: number;
}

/** Contadores usados pelas metas. */
export interface Stats {
  caught: number;
  sold: number;
  orders: number;
  expeditions: number;
  produced: number;
  harvested: number;
  cooked: number;
}

/** Um enfeite no plano da vila. */
export interface PlacedDecoration {
  id: string;
  u: number;
  v: number;
  /** Em radianos. */
  rotation: number;
}

/** Um canteiro da horta. */
export interface Plot {
  cropId: string | null;
  plantedAt: number;
  readyAt: number;
}

export interface Kitchen {
  stoves: number;
  /** Um preparo por fogão ocupado. */
  jobs: { dishId: string; startedAt: number; endsAt: number }[];
}

/** Amizade com um morador. Os dias são os da vila (ver gameplay/day.ts). */
export interface Friend {
  points: number;
  /** Dia do último presente e da última conversa que contou. */
  giftDay: number;
  chatDay: number;
  /** O que o jogador já descobriu que a pessoa adora. */
  tastes: string[];
}

export type TutorialStatus = 'new' | 'active' | 'done';

export interface SaveData {
  version: typeof SAVE_VERSION;
  player: PlayerProgress;
  /** "especie:qualidade" (fresco) ou "especie:qualidade:forma" -> quantidade */
  inventory: Record<string, number>;
  /** especie -> maior peso já pescado, em kg */
  discovered: Record<string, number>;
  expedition: Expedition | null;
  buildings: PlacedBuilding[];
  orders: Order[];
  /** Próximo número de pedido. */
  orderSerial: number;
  /** melhoria -> nível comprado */
  upgrades: Record<string, number>;
  /** Pode haver vários do mesmo tipo. */
  decorations: PlacedDecoration[];
  claimedGoals: string[];
  /** isca -> unidades */
  baits: Record<string, number>;
  activeBait: string | null;
  stats: Stats;
  /** Canteiros do jogador, em ordem de compra. */
  garden: Plot[];
  kitchen: Kitchen;
  /** planta ou prato -> quantidade */
  pantry: Record<string, number>;
  /** área nova -> quando o mato acaba de sair, em ms. Ausente enquanto não foi comprada. */
  areas: Record<string, number>;
  /** Piso das estradas, já contando a obra em andamento, e quando ela acaba, em ms. */
  roads: { level: number; upgradedAt: number };
  /** morador -> amizade. Ausente enquanto ninguém conversou. */
  friends: Record<string, Friend>;
  /** festa -> participação. Ausente enquanto ela não aconteceu com o jogador na vila. */
  festivals: Record<string, FestivalEntry>;
  /** Mares com carta náutica comprada, além da costa rasa. */
  seas: string[];
  /** Mar escolhido para pescar. */
  sea: string;
  /** Semente dos sorteios deste jogador; 0 enquanto a vila não começou. */
  seed: number;
  /** Vezes que a linha foi lançada. */
  casts: number;
  line: FishingLine | null;
  /** Primeiros passos com o Seu Nico. */
  tutorial: TutorialStatus;
}
