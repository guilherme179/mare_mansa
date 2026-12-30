/** Ritmo da amizade: um presente e uma conversa por dia com cada morador. Faltar não tira nada. */
export const FRIENDSHIP = {
  /** Pontos somados para cada coração, do primeiro ao quinto. */
  hearts: [5, 18, 42, 80, 135],
  /** Pontos de um presente conforme o gosto de quem recebe. */
  gift: { loved: 4, liked: 2, plain: 1 },
  chat: 1,
  /** Lembrança de cada coração. */
  rewards: [
    { coins: 60, xp: 15 },
    { coins: 150, xp: 40 },
    { coins: 400, xp: 100 },
    { coins: 1200, xp: 250 },
    { coins: 4000, xp: 600 },
  ],
  /** Corações em que a ajuda do amigo começa e em que ela dobra. */
  perkHearts: [3, 5],
} as const;

export const MAX_HEARTS = FRIENDSHIP.hearts.length;
