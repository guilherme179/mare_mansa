import type { FishingOutcome } from '../app/FishingController';
import { QUALITIES, type Quality } from '../config/fishing';
import { FISH } from '../data/fish';
import { itemKey, unitPrice } from '../gameplay/items';
import { fishIcon } from './fishIcon';

const STARS: Record<Quality, number> = { normal: 1, boa: 2, excelente: 3 };

/** O peixe em destaque quando sai da água. */
export function catchCard({ caught, xp, isNew, isRecord }: FishingOutcome): string {
  const species = FISH.find((f) => f.id === caught.speciesId);
  if (!species) return '';
  const stars = STARS[caught.quality];
  const ribbon = isNew ? 'Nova espécie!' : isRecord ? 'Seu maior até hoje!' : '';
  const price = unitPrice(itemKey(species.id, caught.quality));
  return `
    ${ribbon ? `<b class="ribbon">${ribbon}</b>` : ''}
    <div class="catch-art${isNew || species.rarity !== 'comum' ? ' special' : ''}">${fishIcon(species.id)}</div>
    <strong>${species.name}</strong>
    <span class="stars">${Array.from({ length: 3 }, (_, i) => `<i class="${i < stars ? 'on' : ''}" style="animation-delay:${350 + i * 130}ms">★</i>`).join('')}</span>
    <span>${caught.weightKg.toLocaleString('pt-BR')} kg, qualidade ${QUALITIES[caught.quality].label.toLowerCase()}</span>
    <span class="worth"><b>+${xp} XP</b><b>Vale ${price} ${price === 1 ? 'moeda' : 'moedas'}</b></span>`;
}
