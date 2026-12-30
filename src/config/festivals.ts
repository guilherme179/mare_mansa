/** Balanceamento das festas. Valores provisórios. */
export const FESTIVAL = {
  /** Pedidos de cada edição: todos entregues, a festa está completa. */
  requests: 4,
  /** Prêmio sobre o preço de venda direta: acima das encomendas, porque a festa é rara. */
  bonus: 2,
  coinsPerXp: 4,
  /** Quantos itens um pedido leva, e quanto cresce por nível. */
  amount: { fish: 3, crop: 4, dish: 1 },
  perLevel: { fish: 0.35, crop: 0.4, dish: 0.12 },
} as const;

/** Temporada da semana: esta espécie aparece mais vezes. */
export const SEASON = { boost: 2.5 } as const;
