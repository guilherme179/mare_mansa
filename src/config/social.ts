/** Contas, amigos e visitas. */
export const SOCIAL = {
  name: { min: 3, max: 20 },
  password: { min: 8, max: 100 },
  friends: 50,
  /** Agrados que se pode deixar por dia, um por vila. */
  treatsPerDay: 5,
  /** Quem recebe o agrado. */
  treat: { coins: 40, coinsPerLevel: 15 },
  /** Quem visita também volta com alguma coisa. */
  visitor: { coins: 20, coinsPerLevel: 8, xp: 10 },
} as const;
