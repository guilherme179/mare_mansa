import { QUALITIES } from '../../config/fishing';
import { SEAS } from '../../config/seas';
import { FISH } from '../../data/fish';
import { HONEY } from '../../data/honey';
import { stockCount, storageCapacity } from '../../gameplay/construction';
import { itemName } from '../../gameplay/items';
import { isDish, pantryItem } from '../../gameplay/pantry';
import { isSeaOpen } from '../../gameplay/seas';
import { fishIcon } from '../fishIcon';
import { pantryIcon } from '../pantryIcon';
import { SCENES } from '../thumbs/scenes';
import { card, stock, type PanelContext, type ToolbarPanel } from './common';

const capital = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

const inventory = ({ save }: PanelContext): string =>
  stock(save)
    .map((i) =>
      card({
        art: fishIcon(i.species.id),
        tile: true,
        count: i.quantity,
        title: itemName(i),
        detail: `<span class="sr">Qualidade </span>${QUALITIES[i.quality].label}`,
      }),
    )
    .join('') || card({ art: SCENES.basket, title: 'Vazio', detail: 'Vá pescar!' });

const pantry = ({ save }: PanelContext): string =>
  Object.entries(save.pantry)
    .map(([id, quantity]) => {
      const item = pantryItem(id);
      if (!item) return '';
      return card({
        art: pantryIcon(id),
        tile: true,
        count: quantity,
        title: item.name,
        detail: `${isDish(item) ? 'Prato pronto' : id === HONEY.id ? 'Do Apiário' : 'Da horta'}<br>Vale ${item.price} moedas`,
      });
    })
    .join('') || card({ art: SCENES.basket, title: 'Despensa vazia', detail: 'Colha na horta ou prepare um prato.' });

const album = ({ save, level }: PanelContext): string =>
  SEAS.map(({ id, name }) => {
    const local = FISH.filter((f) => f.region === id).sort((a, b) => a.minLevel - b.minLevel);
    return `<li class="section">${name}<small>${local.filter((f) => f.id in save.discovered).length} de ${local.length}</small></li>${local.map((f) => {
      const record = save.discovered[f.id];
      return record === undefined
        ? card({
            art: fishIcon(f.id, true),
            tile: true,
            title: '???',
            detail: `${capital(f.rarity)}<br>${isSeaOpen(save, id) || f.minLevel > level ? `Do nível ${f.minLevel} em diante` : 'Espera por você aqui'}`,
            muted: true,
          })
        : card({
            art: fishIcon(f.id),
            tile: true,
            title: f.name,
            detail: `${capital(f.rarity)}<br>Vale ${f.basePrice} moedas<br>Recorde: ${record.toLocaleString('pt-BR')} kg`,
          });
    }).join('')}`;
  }).join('');

export const BAG_PANEL: ToolbarPanel = {
  id: 'inventory',
  label: 'Inventário',
  art: SCENES.basket,
  tabs: [
    {
      id: 'stock',
      label: 'Estoque',
      notice: ({ save, now }) => `Ocupado: ${stockCount(save)} de ${storageCapacity(save, now)}.`,
      render: inventory,
    },
    { id: 'pantry', label: 'Despensa', notice: () => 'Colheitas e pratos não ocupam o estoque de peixe.', render: pantry },
    {
      id: 'album',
      label: 'Álbum',
      notice: ({ save }) => `${FISH.filter((f) => f.id in save.discovered).length} de ${FISH.length} espécies descobertas.`,
      render: album,
    },
  ],
};
