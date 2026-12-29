export interface DecorationDefinition {
  id: string;
  name: string;
  cost: number;
  minLevel: number;
}

/** Enfeites da vila (GDD, seção 3.3). Cada um tem um lugar fixo no mapa. */
export const DECORATIONS = [
  { id: 'flowerbed', name: 'Canteiro de flores', cost: 60, minLevel: 1 },
  { id: 'bench', name: 'Banco de madeira', cost: 90, minLevel: 2 },
  { id: 'flag', name: 'Mastro com bandeira', cost: 140, minLevel: 3 },
  { id: 'umbrella', name: 'Guarda-sol de praia', cost: 180, minLevel: 4 },
  { id: 'garland', name: 'Varal de luzes', cost: 260, minLevel: 5 },
  { id: 'palm', name: 'Coqueiros', cost: 320, minLevel: 6 },
  { id: 'well', name: 'Poço de pedra', cost: 420, minLevel: 7 },
  { id: 'statue', name: 'Estátua do grande peixe', cost: 900, minLevel: 9 },
] as const satisfies readonly DecorationDefinition[];

export type DecorationId = (typeof DECORATIONS)[number]['id'];
