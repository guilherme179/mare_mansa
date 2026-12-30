/** Relógio do jogo. Com conta, segue o do servidor; sem conta, o do aparelho. */
let offset = 0;

export const now = (): number => Date.now() + offset;
/** Acerta pelo instante informado pelo servidor. O atraso da rede deixa o relógio um tico atrás, nunca adiantado. */
export const setClock = (serverNow: number | null): void => {
  offset = serverNow === null ? 0 : serverNow - Date.now();
};
