import { DECORATIONS, type DecorationDefinition, type DecorationId } from '../data/decorations';

/** Enfeites livres. */
export const DECORATING = {
  /** Limite na vila inteira, para o jogo seguir leve no celular. */
  max: 80,
  /** As peças andam nesta malha, em unidades da vila: ajuda a alinhar cercas. */
  snap: 0.2,
  /** Cada toque em Girar. */
  turn: Math.PI / 4,
  /** Enquadramento mínimo ao decorar: de longe, o dedo não acerta. */
  minZoom: 1.1,
  /** Quanto a câmera olha abaixo da peça, para a barra não a cobrir. */
  lift: 1.6,
  /** Até onde, em px, o dedo ainda pega a peça. */
  grabPx: 56,
  /** Cerquinhas a esta distância se emendam. */
  magnet: 0.6,
  /** Raio da busca por um lugar livre. */
  search: 9,
  /** Folgas: até a água, até o meio do caminho e quanto duas peças podem se encostar. */
  shore: 0.35,
  path: 0.35,
  overlap: 0.05,
} as const;

/** Onde ficava cada enfeite quando o lugar era fixo: vale para os saves dessa época. */
export const OLD_SPOTS = {
  flowerbed: { u: -1.9, v: -2.4, rotation: 0.3 },
  bench: { u: 2.9, v: -7.4, rotation: -0.6 },
  flag: { u: -13, v: -0.9, rotation: 0.4 },
  umbrella: { u: -7.4, v: 0.8, rotation: 0.2 },
  garland: { u: 2.6, v: -1.9, rotation: 0.75 },
  palm: { u: 10.7, v: -0.8, rotation: 0 },
  well: { u: -4, v: -11.8, rotation: 0.2 },
  statue: { u: 3.4, v: -14, rotation: -0.2 },
} as const satisfies Partial<Record<DecorationId, { u: number; v: number; rotation: number }>>;

export const decorationById = (id: string): (DecorationDefinition & { id: DecorationId }) | undefined => DECORATIONS.find((d) => d.id === id);
