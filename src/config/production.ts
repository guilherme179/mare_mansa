/** Balanceamento de produção, estoque e encomendas. Valores provisórios. */
export const STORAGE = { base: 30, warehouse: 90 } as const;
export const BATCH_SIZE = 5;
/** XP ao iniciar uma obra: uma fração do custo. */
export const BUILD_XP_PER_COIN = 0.1;
export const ORDERS = {
  slots: 3,
  /** Prêmio sobre o preço de venda direta. */
  bonus: 1.5,
  coinsPerXp: 4,
  /** Chance de o pedido incluir um prato ou uma colheita. */
  dishChance: 0.45,
  cropChance: 0.25,
  /** Espera até chegar outro pedido no lugar de um dispensado. */
  dismissCooldownMs: 2 * 60_000,
} as const;
