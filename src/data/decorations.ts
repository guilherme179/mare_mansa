import type { FestivalId } from './festivals';
import type { ResidentId } from './friends';

/** Peça que não se compra: vem de um grande amigo ou de uma festa. */
export type GiftSource = { friend: ResidentId } | { festival: FestivalId };

export interface DecorationDefinition {
  gift?: GiftSource;
  id: string;
  name: string;
  cost: number;
  minLevel: number;
  /** Largura de uma peça, para a próxima cópia nascer ao lado. */
  width: number;
  /**
   * Onde a peça toca o chão, em círculos [x, z, raio] no plano dela.
   * Só isso ocupa lugar: por baixo de um varal ou de um arco dá para passar.
   */
  feet: readonly (readonly [number, number, number])[];
}

/** Enfeites da vila (GDD, seção 3.3). O jogador escolhe o lugar e pode ter vários iguais. */
export const DECORATIONS = [
  { id: 'stones', name: 'Pedras de jardim', cost: 15, minLevel: 1, width: 1, feet: [[0, 0, 0.35]] },
  { id: 'fence', name: 'Cerquinha', cost: 25, minLevel: 1, width: 1.4, feet: [[-0.45, 0, 0.18], [0, 0, 0.18], [0.45, 0, 0.18]] },
  { id: 'flowerbed', name: 'Canteiro de flores', cost: 60, minLevel: 1, width: 1.7, feet: [[-0.45, 0, 0.4], [0.45, 0, 0.4]] },
  { id: 'flowerpot', name: 'Vaso de flores', cost: 40, minLevel: 2, width: 0.9, feet: [[0, 0, 0.3]] },
  { id: 'bench', name: 'Banco de madeira', cost: 90, minLevel: 2, width: 1.7, feet: [[-0.45, 0, 0.35], [0.45, 0, 0.35]] },
  { id: 'topiary', name: 'Arbusto podado', cost: 70, minLevel: 3, width: 1.1, feet: [[0, 0, 0.42]] },
  { id: 'lamp', name: 'Poste de luz', cost: 120, minLevel: 3, width: 1.4, feet: [[0, 0, 0.25]] },
  { id: 'flag', name: 'Mastro com bandeira', cost: 140, minLevel: 3, width: 1.4, feet: [[0, 0, 0.35]] },
  { id: 'umbrella', name: 'Guarda-sol de praia', cost: 180, minLevel: 4, width: 2.4, feet: [[0, 0, 0.4], [0.9, 0.2, 0.55]] },
  { id: 'buoys', name: 'Boias coloridas', cost: 110, minLevel: 4, width: 1.2, feet: [[0, 0, 0.45]] },
  { id: 'garland', name: 'Varal de luzes', cost: 260, minLevel: 5, width: 4, feet: [[-2, 0, 0.15], [2, 0, 0.15]] },
  { id: 'picnic', name: 'Mesa de piquenique', cost: 240, minLevel: 5, width: 2, feet: [[-0.4, 0, 0.65], [0.4, 0, 0.65]] },
  { id: 'palm', name: 'Coqueiros', cost: 320, minLevel: 6, width: 2.4, feet: [[0, 0, 0.3], [0.9, 0.6, 0.3]] },
  { id: 'well', name: 'Poço de pedra', cost: 420, minLevel: 7, width: 1.9, feet: [[0, 0, 0.75]] },
  { id: 'cherry', name: 'Cerejeira', cost: 650, minLevel: 7, width: 2.4, feet: [[0, 0, 0.4]] },
  { id: 'arch', name: 'Arco de flores', cost: 800, minLevel: 8, width: 2.6, feet: [[-1.1, 0, 0.22], [1.1, 0, 0.22]] },
  { id: 'statue', name: 'Estátua do grande peixe', cost: 900, minLevel: 9, width: 2, feet: [[-0.3, 0, 0.6], [0.3, 0, 0.6]] },
  { id: 'boatbed', name: 'Barco florido', cost: 1600, minLevel: 9, width: 2.8, feet: [[-0.8, 0, 0.5], [0, 0, 0.55], [0.8, 0, 0.5]] },
  { id: 'fountain', name: 'Chafariz', cost: 4000, minLevel: 10, width: 2.8, feet: [[0, 0, 1.15]] },
  { id: 'windmill', name: 'Moinho de vento', cost: 9000, minLevel: 11, width: 2.6, feet: [[0, 0, 0.95]] },
  { id: 'hammock', name: 'Rede na sombra', cost: 12000, minLevel: 12, width: 3, feet: [[-1.15, 0, 0.3], [0, 0, 0.4], [1.15, 0, 0.3]] },
  { id: 'bandstand', name: 'Coreto', cost: 15000, minLevel: 12, width: 3.6, feet: [[0, 0, 1.5]] },
  { id: 'mermaid', name: 'Estátua da sereia', cost: 22000, minLevel: 13, width: 2, feet: [[0, 0, 0.8]] },
  { id: 'carousel', name: 'Carrossel do mar', cost: 40000, minLevel: 14, width: 3.8, feet: [[0, 0, 1.6]] },
  { id: 'whale', name: 'Baleia de topiaria', cost: 60000, minLevel: 15, width: 3.8, feet: [[-0.9, 0, 0.75], [0, 0, 0.9], [0.9, 0, 0.75]] },
  { id: 'balloon', name: 'Balão de passeio', cost: 120000, minLevel: 18, width: 3.2, feet: [[0, 0, 0.9]] },
  { id: 'compass', name: 'Rosa dos ventos', cost: 250000, minLevel: 20, width: 3.8, feet: [[0, 0, 1.6]] },
  // Lembranças dos moradores: uma só de cada, para sempre.
  { id: 'fairstall', name: 'Banquinha da Dona Cida', cost: 0, minLevel: 1, width: 2.4, feet: [[-0.45, 0, 0.65], [0.45, 0, 0.65]], gift: { friend: 'cida' } },
  { id: 'clayoven', name: 'Forno de barro do Bento', cost: 0, minLevel: 1, width: 2.4, feet: [[0, 0, 0.95]], gift: { friend: 'bento' } },
  { id: 'minilight', name: 'Farolzinho do Seu Nico', cost: 0, minLevel: 1, width: 2, feet: [[0, 0, 0.75]], gift: { friend: 'nico' } },
  { id: 'crateboat', name: 'Barco de caixote da Lia', cost: 0, minLevel: 1, width: 2.4, feet: [[-0.5, 0, 0.55], [0.5, 0, 0.55]], gift: { friend: 'lia' } },
  { id: 'windowbench', name: 'Banco das janelas do Tonho', cost: 0, minLevel: 1, width: 2.4, feet: [[-0.55, 0, 0.45], [0.55, 0, 0.45]], gift: { friend: 'tonho' } },
  { id: 'shadetree', name: 'Árvore da Rosa', cost: 0, minLevel: 1, width: 3, feet: [[0, 0, 0.7]], gift: { friend: 'rosa' } },
  { id: 'porchset', name: 'Cantinho do Zeca', cost: 0, minLevel: 1, width: 2.6, feet: [[-0.6, 0, 0.6], [0.6, 0, 0.6]], gift: { friend: 'zeca' } },
  // Prêmios das festas: cada edição completa dá mais um.
  { id: 'lightraft', name: 'Jangada das luzes', cost: 0, minLevel: 1, width: 2.6, feet: [[-0.6, 0, 0.6], [0.6, 0, 0.6]], gift: { festival: 'virada' } },
  { id: 'puppet', name: 'Boneco gigante', cost: 0, minLevel: 1, width: 2.4, feet: [[0, 0, 0.8]], gift: { festival: 'carnaval' } },
  { id: 'lanterntree', name: 'Árvore das lanternas', cost: 0, minLevel: 1, width: 3, feet: [[0, 0, 0.6]], gift: { festival: 'lanternas' } },
  { id: 'cauldron', name: 'Caldeirão da fartura', cost: 0, minLevel: 1, width: 2.4, feet: [[0, 0, 0.95]], gift: { festival: 'fartura' } },
  { id: 'bonfire', name: 'Fogueira do arraial', cost: 0, minLevel: 1, width: 2.2, feet: [[0, 0, 0.85]], gift: { festival: 'junina' } },
  { id: 'kites', name: 'Mastro das pipas', cost: 0, minLevel: 1, width: 3, feet: [[0, 0, 0.5]], gift: { festival: 'ventos' } },
  { id: 'flowerclock', name: 'Relógio de flores', cost: 0, minLevel: 1, width: 3.2, feet: [[0, 0, 1.3]], gift: { festival: 'primavera' } },
  { id: 'trophy', name: 'Troféu da regata', cost: 0, minLevel: 1, width: 2, feet: [[0, 0, 0.75]], gift: { festival: 'regata' } },
  { id: 'seatree', name: 'Pinheiro do mar', cost: 0, minLevel: 1, width: 2.6, feet: [[0, 0, 0.9]], gift: { festival: 'natal' } },
] as const satisfies readonly DecorationDefinition[];

export type DecorationId = (typeof DECORATIONS)[number]['id'];

/** Os que têm preço na loja. */
export const SHOP_DECORATIONS: readonly DecorationDefinition[] = DECORATIONS.filter((d) => !('gift' in d));
export const GIFT_DECORATIONS: readonly (DecorationDefinition & { gift: GiftSource })[] = DECORATIONS.filter((d) => 'gift' in d);
