import type { CropId } from './crops';
import type { HoneyDefinition } from './honey';
import type { Form } from './recipes';

export type DishId = 'escabeche' | 'caldo' | 'pirao' | 'isca-frita' | 'ceviche' | 'moqueca' | 'bolinho' | 'caldeirada' | 'glaceado' | 'espetinho' | 'banquete';
/** O que vem da terra: as plantas da horta e o mel do Apiário. */
export type IngredientId = CropId | HoneyDefinition['id'];

/** Grupos de peixe das receitas: qualquer espécie do grupo serve. */
export const FISH_GROUPS = {
  pequeno: { name: 'Peixe pequeno', species: ['sardinha', 'manjuba', 'sargentinho'] },
  posta: { name: 'Peixe de posta', species: ['tainha', 'corvina', 'robalo', 'pescada', 'budiao', 'cirurgiao', 'batata', 'namorado', 'bonito', 'cavala', 'xareu', 'papagaio', 'voador'] },
  nobre: { name: 'Peixe nobre', species: ['garoupa', 'linguado', 'frade', 'cherne', 'tamboril', 'dourado', 'atum', 'galo'] },
} as const;

export type FishGroup = keyof typeof FISH_GROUPS;

export interface DishDefinition {
  id: DishId;
  name: string;
  fish: { group: FishGroup; form: Form; quantity: number };
  crops: Partial<Record<IngredientId, number>>;
  cookSeconds: number;
  price: number;
  xp: number;
  minLevel: number;
}

/** Pratos da Cozinha: juntam a pesca, a horta e, nos melhores, a Peixaria e o Defumador. */
export const DISHES: readonly DishDefinition[] = [
  { id: 'escabeche', name: 'Escabeche', fish: { group: 'pequeno', form: 'fresco', quantity: 2 }, crops: { tomate: 2 }, cookSeconds: 5 * 60, price: 26, xp: 5, minLevel: 3 },
  { id: 'caldo', name: 'Caldo de peixe', fish: { group: 'posta', form: 'fresco', quantity: 1 }, crops: { tomate: 1, coentro: 2 }, cookSeconds: 15 * 60, price: 44, xp: 8, minLevel: 3 },
  { id: 'pirao', name: 'Pirão', fish: { group: 'posta', form: 'fresco', quantity: 1 }, crops: { mandioca: 3 }, cookSeconds: 30 * 60, price: 68, xp: 11, minLevel: 4 },
  { id: 'isca-frita', name: 'Isca com mandioca', fish: { group: 'pequeno', form: 'file', quantity: 3 }, crops: { mandioca: 2, limao: 1 }, cookSeconds: 20 * 60, price: 92, xp: 14, minLevel: 6 },
  { id: 'ceviche', name: 'Ceviche', fish: { group: 'posta', form: 'file', quantity: 2 }, crops: { limao: 3, coentro: 1 }, cookSeconds: 45 * 60, price: 165, xp: 20, minLevel: 7 },
  { id: 'moqueca', name: 'Moqueca', fish: { group: 'posta', form: 'fresco', quantity: 3 }, crops: { tomate: 2, coco: 2, coentro: 2 }, cookSeconds: 2 * 3600, price: 200, xp: 26, minLevel: 8 },
  { id: 'bolinho', name: 'Bolinho defumado', fish: { group: 'posta', form: 'defumado', quantity: 1 }, crops: { mandioca: 3, coentro: 1 }, cookSeconds: 60 * 60, price: 140, xp: 20, minLevel: 9 },
  { id: 'caldeirada', name: 'Caldeirada da vila', fish: { group: 'nobre', form: 'fresco', quantity: 2 }, crops: { tomate: 3, mandioca: 2, coco: 2, limao: 1 }, cookSeconds: 4 * 3600, price: 340, xp: 45, minLevel: 11 },
  { id: 'glaceado', name: 'Peixe no mel', fish: { group: 'posta', form: 'file', quantity: 2 }, crops: { mel: 1, limao: 2 }, cookSeconds: 90 * 60, price: 260, xp: 34, minLevel: 13 },
  { id: 'espetinho', name: 'Espetinho agridoce', fish: { group: 'pequeno', form: 'defumado', quantity: 4 }, crops: { mel: 2, mandioca: 2 }, cookSeconds: 60 * 60, price: 310, xp: 38, minLevel: 15 },
  { id: 'banquete', name: 'Banquete da maré', fish: { group: 'nobre', form: 'defumado', quantity: 2 }, crops: { mel: 3, coco: 3, limao: 2, tomate: 3 }, cookSeconds: 6 * 3600, price: 820, xp: 80, minLevel: 18 },
];
