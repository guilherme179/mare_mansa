export const CAMERA = {
  /** Azimute de 45° e elevação de atan(1/√2): isométrica verdadeira. */
  azimuth: Math.PI / 4,
  elevation: Math.atan(Math.SQRT1_2),
  distance: 80,
  /** Área mínima visível (unidades de mundo) com zoom 1. */
  viewHeight: 22,
  viewWidth: 20,
  zoom: { initial: 0.9, min: 0.42, max: 2.6, wheelSpeed: 0.0012, buttonStep: 1.25 },
  /** Limites do alvo da câmera, no plano da vila. */
  bounds: { minU: -40, maxU: 40, minV: -40, maxV: 6 },
  home: { u: 0, v: -3.2 },
  /** Quanto maior, mais rápido a câmera alcança o destino. */
  damping: 14,
  buildView: { u: 0, v: -9.5, zoom: 0.66 },
  /** Enquadra a horta: no celular, livre dos botões e com canteiros de uns 53 × 31 px, fora a planta. */
  /** Distância mínima em px entre canteiros para o dedo acertar; abaixo dela, o toque aproxima a câmera. */
  minPlotTap: 40,
  gardenView: { u: 7.2, v: 1.2, zoom: 2 },
  fishingView: { u: -1, v: 6, zoom: 1.6 },
  /** Quanto a câmera anda em volta de um cenário longe da ilha. */
  spotReach: 3,
  keyboardSpeed: 14,
} as const;
