import type { SaveData } from '../../shared/save';
import { honeyState } from './apiary';
import { incomeState } from './income';
import { festivalNow } from './calendar';
import { isRipe } from './garden';

/** O que ficou pronto enquanto o jogador esteve fora, em frases curtas. */
export function readyNews(save: SaveData, now: number): string[] {
  const ripe = save.garden.filter((p) => isRipe(p, now)).length;
  const dishes = save.kitchen.jobs.filter((j) => now >= j.endsAt).length;
  const products = save.buildings.filter((b) => b.job && now >= b.job.endsAt).length;
  const coins = save.buildings.reduce((sum, b) => sum + (now >= b.readyAt ? (incomeState(save, b, now)?.amount ?? 0) : 0), 0);
  const honey = save.buildings.reduce((sum, b) => sum + (now >= b.readyAt ? (honeyState(b, now)?.amount ?? 0) : 0), 0);
  const party = festivalNow(now);
  // Só nos primeiros dias, para não repetir a notícia.
  const arrived = party && now - party.startsAt < 3 * 86_400_000 ? `o Barco da Festa chegou trazendo ${party.festival.article} ${party.festival.name}` : '';
  return [
    arrived,
    ripe ? (ripe === 1 ? 'um canteiro está no ponto de colher' : `${ripe} canteiros estão no ponto de colher`) : '',
    dishes ? (dishes === 1 ? 'um prato ficou pronto' : `${dishes} pratos ficaram prontos`) : '',
    save.expedition && now >= save.expedition.endsAt ? 'o barco voltou carregado' : '',
    honey >= 4 ? 'as abelhas encheram os potes de mel' : '',
    products ? 'tem produção esperando por você' : '',
    coins >= 40 ? `os cofres juntaram ${coins.toLocaleString('pt-BR')} moedas` : '',
  ].filter(Boolean);
}

/** Junta as frases como gente fala: "a, b e c". */
export const sentence = (parts: readonly string[]): string =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}`;
