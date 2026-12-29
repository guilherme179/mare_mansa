import { isDish, pantryItem } from '../gameplay/pantry';
import { cropIcon } from './thumbs/crops';
import { dishIcon } from './thumbs/dishes';

/** Desenho de uma colheita ou de um prato; vazio para ids desconhecidos. */
export function pantryIcon(id: string): string {
  const item = pantryItem(id);
  if (!item) return '';
  return isDish(item) ? dishIcon(item.id) : cropIcon(item.id);
}
