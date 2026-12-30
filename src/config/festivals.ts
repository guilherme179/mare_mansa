/** Balanceamento das festas. Valores provisórios. */
export const FESTIVAL = {
  /** Pedidos de cada edição: todos entregues, a festa está completa. */
  requests: 6,
  /** Antes disto o jogador ainda está conhecendo a vila. */
  minLevel: 3,
  /** Prêmio sobre o preço de venda direta: acima das encomendas, porque a festa é rara. */
  bonus: 2,
  coinsPerXp: 4,
  /** Quantos itens um pedido leva, e quanto cresce por nível. */
  amount: { fish: 6, crop: 6, dish: 2 },
  perLevel: { fish: 0.6, crop: 0.8, dish: 0.2 },
} as const;

/** Temporada da semana: esta espécie aparece mais vezes. */
export const SEASON = { boost: 2.5 } as const;
