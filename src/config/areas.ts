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
  /** Elipse de terra que se junta à ilha, e o desenho irregular da costa dela. */
  land: { u: number; v: number; radiusU: number; radiusV: number; phase: number };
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
    land: { u: -34, v: -10, radiusU: 14, radiusV: 9.5, phase: 0.6 },
    border: { axis: 'u', at: -24 }, sign: { u: -23.2, v: -8.4, rotation: 0.5 }, view: { u: -33, v: -7.5, zoom: 0.95 },
  },
  {
    id: 'bosque', name: 'Bosque das Abelhas', description: 'Uma árvore gigante, um laguinho e flores que as abelhas adoram.',
    cost: 80000, minLevel: 13, clearSeconds: 4 * 3600,
    land: { u: 1, v: -37, radiusU: 15, radiusV: 10.5, phase: 2.2 },
    border: { axis: 'v', at: -28.6 }, sign: { u: 2.9, v: -28.2, rotation: 0.2 }, view: { u: 1, v: -34, zoom: 0.95 },
  },
  {
    id: 'mirante', name: 'Morro do Mirante', description: 'O ponto mais alto da ilha. De lá se vê o mar inteiro.',
    cost: 180000, minLevel: 16, clearSeconds: 8 * 3600,
    land: { u: 34, v: -12, radiusU: 14, radiusV: 10, phase: 4.1 },
    border: { axis: 'u', at: 24.4 }, sign: { u: 23.6, v: -8.9, rotation: -0.4 }, view: { u: 34, v: -9.5, zoom: 0.95 },
  },
] as const satisfies readonly AreaDefinition[];

export type AreaId = (typeof AREAS)[number]['id'];

/** O morro: topo plano e encosta suave até `base`. */
export const HILL = { u: 39, v: -14, height: 2.2, top: 3, base: 7.2 } as const;

/** XP por moeda ao abrir uma área: ela é para gastar moedas. */
export const AREA_XP_PER_COIN = 0.02;

/** Enfeites a mais que cada área aberta permite. */
export const AREA_DECORATIONS = 20;

/** A que área pertence um ponto; null na vila de sempre. */
export function areaAt(u: number, v: number): AreaId | null {
  for (const { id, border } of AREAS) {
    const x = border.axis === 'u' ? u : v;
    if (border.at < 0 ? x < border.at : x > border.at) return id;
  }
  return null;
}
