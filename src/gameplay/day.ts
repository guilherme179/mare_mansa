/** Dia no relógio de quem joga: vira à meia-noite, não 24 horas depois. */
export const dayOf = (now: number): number => Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / 86_400_000);
