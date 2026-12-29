import type { BuildingId } from './buildings';

export type Form = 'fresco' | 'file' | 'defumado';

export const FORMS: Record<Form, { label: string; price: number }> = {
  fresco: { label: 'Fresco', price: 1 },
  file: { label: 'Filé', price: 1.8 },
  defumado: { label: 'Defumado', price: 2.6 },
};

export interface Recipe {
  buildingId: BuildingId;
  output: Exclude<Form, 'fresco'>;
  secondsPerUnit: number;
  xpPerUnit: number;
}

export const RECIPES: readonly Recipe[] = [
  { buildingId: 'fishmonger', output: 'file', secondsPerUnit: 20, xpPerUnit: 6 },
  { buildingId: 'smokehouse', output: 'defumado', secondsPerUnit: 45, xpPerUnit: 10 },
];
