/** Balanceamento de produção, estoque e encomendas. Valores provisórios. */
export const STORAGE = { base: 30 } as const;
/** XP ao iniciar uma obra: uma fração do custo. */
export const BUILD_XP_PER_COIN = 0.1;
/** Teto, para as obras caras do fim não darem um nível inteiro. */
export const BUILD_XP_MAX = 2500;
export const ORDERS = {
  /** Prêmio sobre o preço de venda direta. */
  bonus: 1.5,
  coinsPerXp: 4,
  /** Chance de o pedido incluir um prato ou uma colheita. */
  dishChance: 0.45,
  cropChance: 0.25,
  /** Espera até chegar outro pedido no lugar de um dispensado. */
  dismissCooldownMs: 2 * 60_000,
} as const;
