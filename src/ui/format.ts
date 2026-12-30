import { TIME_ZONE } from '../gameplay/day';

export function formatDuration(ms: number): string {
  const total = Math.ceil(ms / 1000);
  // Acima de uma hora os segundos só atrapalham.
  if (total >= 3600) {
    const hours = Math.floor(total / 3600);
    const rest = Math.floor((total % 3600) / 60);
    return rest ? `${hours} h ${rest} min` : `${hours} h`;
  }
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** "28 de dezembro". */
export const formatDay = (ms: number): string => new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: TIME_ZONE });
/** "De 5 a 22 de fevereiro", sem repetir o mês. */
export function formatDays(from: number, to: number): string {
  const [start, end] = [formatDay(from), formatDay(to)];
  const [day, month] = start.split(' de ');
  return `De ${end.endsWith(` de ${month}`) ? day : start} a ${end}`;
}
