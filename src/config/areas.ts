/**
 * Áreas novas da ilha. Aparecem desde o começo como mata fechada; o jogador paga para abrir o caminho.
 * Preços e níveis provisórios, medidos com `scripts/simulate.mjs`.
 */
export interface AreaDefinition {
  id: string;
  name: string;
  description: string;
  cost: number;
  minLevel: number;
  /** Tempo para limpar o mato. */
  clearSeconds: number;
  /** Retângulo que cobre a área, para sortear o que nasce nela. */
  land: { u: number; v: number; halfU: number; halfV: number };
  /** Onde a área começa: além desta linha, no eixo dado. */
  border: { axis: 'u' | 'v'; at: number };
  /** Placa no fim da trilha, antes da mata. */
  sign: { u: number; v: number; rotation: number };
  view: { u: number; v: number; zoom: number };
}

export const AREAS = [
  {
    id: 'enseada', name: 'Enseada dos Coqueiros', description: 'Praia escondida, com sombra de coqueiro e um barco antigo na areia.',
    cost: 30000, minLevel: 11, clearSeconds: 3600,
    land: { u: -44.5, v: -25, halfU: 12, halfV: 29 },
    border: { axis: 'u', at: -32.6 }, sign: { u: -31.4, v: -7.4, rotation: 0.4 }, view: { u: -42, v: -12, zoom: 0.8 },
  },
  {
    id: 'bosque', name: 'Bosque das Abelhas', description: 'Uma árvore gigante, um laguinho e flores que as abelhas adoram.',
    cost: 80000, minLevel: 13, clearSeconds: 4 * 3600,
    land: { u: 0, v: -45.5, halfU: 33, halfV: 9 },
    border: { axis: 'v', at: -36.4 }, sign: { u: 3.9, v: -35.2, rotation: 0.1 }, view: { u: 0, v: -41, zoom: 0.8 },
  },
  {
    id: 'mirante', name: 'Morro do Mirante', description: 'O ponto mais alto da ilha. De lá se vê o mar inteiro.',
    cost: 180000, minLevel: 16, clearSeconds: 8 * 3600,
    land: { u: 44.5, v: -25, halfU: 12, halfV: 29 },
    border: { axis: 'u', at: 32.6 }, sign: { u: 31.4, v: -7.5, rotation: -0.4 }, view: { u: 42, v: -14, zoom: 0.8 },
  },
] as const satisfies readonly AreaDefinition[];

export type AreaId = (typeof AREAS)[number]['id'];

/** O morro: topo plano e encosta suave até `base`. */
export const HILL = { u: 43.5, v: -22, height: 2.4, top: 4.2, base: 9 } as const;

/** XP por moeda ao abrir uma área: ela é para gastar moedas. */
export const AREA_XP_PER_COIN = 0.02;

/** Enfeites a mais que cada área aberta permite. */
export const AREA_DECORATIONS = 20;

/** A que área pertence um ponto; null na vila de sempre. */
export function areaAt(u: number, v: number): AreaId | null {
  // As faixas dos lados vão até o fundo da ilha; o bosque fica entre elas.
  const past = ({ border }: AreaDefinition): boolean => (border.at < 0 ? -1 : 1) * ((border.axis === 'u' ? u : v) - border.at) > 0;
  const found = AREAS.filter(past);
  return (found.find((a) => a.border.axis === 'u') ?? found[0])?.id ?? null;
}
