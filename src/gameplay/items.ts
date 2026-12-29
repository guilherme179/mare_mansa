import { QUALITIES, type Quality } from '../config/fishing';
import { FISH, type FishSpecies } from '../data/fish';
import { FORMS, type Form } from '../data/recipes';

export const itemKey = (speciesId: string, quality: Quality, form: Form = 'fresco'): string =>
  form === 'fresco' ? `${speciesId}:${quality}` : `${speciesId}:${quality}:${form}`;

export interface Item {
  species: FishSpecies;
  quality: Quality;
  form: Form;
}

/** Retorna null para chaves desconhecidas (o save local pode ter sido editado). */
export function parseItem(key: string): Item | null {
  const [speciesId, quality, form = 'fresco', extra] = key.split(':');
  const species = FISH.find((f) => f.id === speciesId);
  if (!species || extra !== undefined || !quality || !Object.hasOwn(QUALITIES, quality) || !Object.hasOwn(FORMS, form)) {
    return null;
  }
  return { species, quality: quality as Quality, form: form as Form };
}

export function unitPrice(key: string): number {
  const item = parseItem(key);
  return item ? Math.round(item.species.basePrice * QUALITIES[item.quality].price * FORMS[item.form].price) : 0;
}

export function itemName(item: Item): string {
  return item.form === 'fresco' ? item.species.name : `${item.species.name} ${item.form === 'file' ? 'em filé' : 'defumado'}`;
}
