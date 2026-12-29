import { isDish, pantryItem } from '../gameplay/pantry';
import { cropIcon } from './thumbs/crops';
import { dishIcon, HONEY_ICON } from './thumbs/dishes';

/** Desenho de uma colheita, do mel ou de um prato; vazio para ids desconhecidos. */
export function pantryIcon(id: string): string {
  const item = pantryItem(id);
  if (!item) return '';
  if (isDish(item)) return dishIcon(item.id);
  return item.id === 'mel' ? HONEY_ICON : cropIcon(item.id);
}
