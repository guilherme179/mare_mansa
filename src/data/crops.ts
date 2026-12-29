export type CropId = 'tomate' | 'coentro' | 'mandioca' | 'limao' | 'coco';

export interface CropDefinition {
  id: CropId;
  name: string;
  /** Preço da muda. */
  cost: number;
  growSeconds: number;
  /** Quantos saem de um canteiro. */
  yield: number;
  price: number;
  xp: number;
  minLevel: number;
}

/**
 * Plantas da horta. Os tempos vão de uma pausa curta a uma noite de sono:
 * cada visita à vila encontra algo pronto. Nada murcha.
 */
export const CROPS: readonly CropDefinition[] = [
  { id: 'tomate', name: 'Tomate', cost: 2, growSeconds: 2 * 60, yield: 2, price: 3, xp: 1, minLevel: 2 },
  { id: 'coentro', name: 'Coentro', cost: 4, growSeconds: 15 * 60, yield: 3, price: 4, xp: 2, minLevel: 3 },
  { id: 'mandioca', name: 'Mandioca', cost: 8, growSeconds: 60 * 60, yield: 3, price: 8, xp: 4, minLevel: 4 },
  { id: 'limao', name: 'Limão', cost: 14, growSeconds: 4 * 3600, yield: 4, price: 13, xp: 8, minLevel: 6 },
  { id: 'coco', name: 'Coco', cost: 24, growSeconds: 8 * 3600, yield: 4, price: 22, xp: 12, minLevel: 7 },
];
