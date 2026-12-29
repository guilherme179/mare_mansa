/** Vem do Apiário, não da horta: entra nos pratos e nas vendas como uma colheita. */
export const HONEY = { id: 'mel', name: 'Mel', price: 45, hoursCap: 8 } as const;

export type HoneyDefinition = typeof HONEY;
