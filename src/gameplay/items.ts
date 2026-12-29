import { QUALITIES, type Quality } from '../config/fishing';
import { FISH, type FishSpecies } from '../data/fish';

export const itemKey = (speciesId: string, quality: Quality): string => `${speciesId}:${quality}`;

/** Retorna null para chaves desconhecidas (o save local pode ter sido editado). */
export function parseItem(key: string): { species: FishSpecies; quality: Quality } | null {
  const [speciesId, quality, extra] = key.split(':');
  const species = FISH.find((f) => f.id === speciesId);
  if (!species || extra !== undefined || !quality || !Object.hasOwn(QUALITIES, quality)) return null;
  return { species, quality: quality as Quality };
}

export function unitPrice(key: string): number {
  const item = parseItem(key);
  return item ? Math.round(item.species.basePrice * QUALITIES[item.quality].price) : 0;
}
