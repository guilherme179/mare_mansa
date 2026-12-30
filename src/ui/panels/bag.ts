import { FIGHT, QUALITIES } from '../../config/fishing';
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

const inventory = ({ save }: PanelContext): string =>
  stock(save)
    .map((i) =>
      card({
        art: fishIcon(i.species.id),
        title: itemName(i),
        detail: `Peixe ${i.species.rarity}, qualidade ${QUALITIES[i.quality].label.toLowerCase()}`,
        side: `<b>×${i.quantity}</b>`,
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
        title: item.name,
        detail: `${isDish(item) ? 'Prato pronto' : id === HONEY.id ? 'Do Apiário' : 'Colheita da horta'}, vale ${item.price} moedas`,
        side: `<b>×${quantity}</b>`,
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
            title: '???',
            detail: `Peixe ${f.rarity}, ${isSeaOpen(save, id) || f.minLevel > level ? `aparece a partir do nível ${f.minLevel}` : 'espera por você neste mar'}`,
            muted: true,
          })
        : card({
            art: fishIcon(f.id),
            title: f.name,
            detail: `Peixe ${f.rarity} que vale ${f.basePrice} moedas<br>Seu recorde: ${record.toLocaleString('pt-BR')} kg`,
            side: `<small>+${FIGHT[f.rarity].xp} XP</small>`,
          });
    }).join('')}`;
  }).join('');

export const BAG_PANEL: ToolbarPanel = {
  id: 'inventory',
  label: 'Inventário',
  icon: 'inventory',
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
