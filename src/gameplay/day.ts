/**
 * O dia da vila segue o relógio de Brasília (UTC-3, sem horário de verão) em qualquer aparelho:
 * o navegador e o servidor precisam concordar sobre quando é meia-noite.
 */
export const TIME_ZONE = 'America/Sao_Paulo';
const OFFSET_MS = -3 * 3_600_000;
const DAY_MS = 86_400_000;

/** Número do dia: vira à meia-noite, não 24 horas depois. */
export const dayOf = (now: number): number => Math.floor((now + OFFSET_MS) / DAY_MS);
/** Instante de uma data da vila. Mês de 1 a 12. */
export const villageTime = (year: number, month: number, day: number, hour = 0): number => Date.UTC(year, month - 1, day, hour) - OFFSET_MS;
export const villageYear = (now: number): number => new Date(now + OFFSET_MS).getUTCFullYear();
