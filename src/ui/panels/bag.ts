import { FIGHT, QUALITIES } from '../../config/fishing';
import { FISH } from '../../data/fish';
import { stockCount, storageCapacity } from '../../gameplay/construction';
import { itemName } from '../../gameplay/items';
import { fishIcon } from '../fishIcon';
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

const album = ({ save }: PanelContext): string =>
  [...FISH]
    .sort((a, b) => a.minLevel - b.minLevel)
    .map((f) => {
      const record = save.discovered[f.id];
      return record === undefined
        ? card({
            art: fishIcon(f.id, true),
            title: '???',
            detail: `Peixe ${f.rarity}, aparece a partir do nível ${f.minLevel}`,
            muted: true,
          })
        : card({
            art: fishIcon(f.id),
            title: f.name,
            detail: `Peixe ${f.rarity} que vale ${f.basePrice} moedas<br>Seu recorde: ${record.toLocaleString('pt-BR')} kg`,
            side: `<small>+${FIGHT[f.rarity].xp} XP</small>`,
          });
    })
    .join('');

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
    {
      id: 'album',
      label: 'Álbum',
      notice: ({ save }) => `${FISH.filter((f) => f.id in save.discovered).length} de ${FISH.length} espécies descobertas.`,
      render: album,
    },
  ],
};
