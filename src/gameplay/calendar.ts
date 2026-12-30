/** O ano da vila, no relógio de quem joga: que festa é agora e quais vêm depois. */
import { FESTIVALS, type FestivalDefinition } from '../data/festivals';

export interface Edition {
  festival: FestivalDefinition;
  /** Ano em que ela começou. */
  year: number;
  startsAt: number;
  endsAt: number;
}

function editionOf(festival: FestivalDefinition, year: number): Edition {
  const [[fromMonth, fromDay], [toMonth, toDay]] = [festival.from, festival.to];
  // A virada do ano começa em um e termina no outro.
  const endYear = toMonth < fromMonth ? year + 1 : year;
  return { festival, year, startsAt: new Date(year, fromMonth - 1, fromDay).getTime(), endsAt: new Date(endYear, toMonth - 1, toDay + 1).getTime() };
}

/** Todas as edições por perto, em ordem. */
function editions(now: number): Edition[] {
  const year = new Date(now).getFullYear();
  return [year - 1, year, year + 1].flatMap((y) => FESTIVALS.map((f) => editionOf(f, y))).sort((a, b) => a.startsAt - b.startsAt);
}

export const festivalNow = (now: number): Edition | null => editions(now).find((e) => now >= e.startsAt && now < e.endsAt) ?? null;
/** As próximas, a começar pela mais perto. Cada festa aparece uma vez. */
export const comingFestivals = (now: number): Edition[] => editions(now).filter((e) => e.startsAt > now).slice(0, FESTIVALS.length);
