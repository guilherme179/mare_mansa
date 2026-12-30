export const CAMERA = {
  /** Azimute de 45° e elevação de atan(1/√2): isométrica verdadeira. */
  azimuth: Math.PI / 4,
  elevation: Math.atan(Math.SQRT1_2),
  distance: 80,
  /** Área mínima visível (unidades de mundo) com zoom 1. */
  viewHeight: 22,
  viewWidth: 20,
  zoom: { initial: 0.76, min: 0.36, max: 2.6, wheelSpeed: 0.0012, buttonStep: 1.25 },
  /** Limites do alvo da câmera, no plano da vila. */
  bounds: { minU: -48, maxU: 48, minV: -48, maxV: 6 },
  home: { u: 1, v: -7.5 },
  /** Quanto maior, mais rápido a câmera alcança o destino. */
  damping: 14,
  buildView: { u: 0, v: -17, zoom: 0.5 },
  /** Distância mínima em px entre canteiros para o dedo acertar; abaixo dela, o toque aproxima a câmera. */
  minPlotTap: 40,
  /** Enquadra a horta: no celular, livre dos botões e com canteiros de uns 53 × 31 px, fora a planta. */
  gardenView: { u: 10.8, v: 1.1, zoom: 2 },
  /** Enquadra a ponta do cais, por onde a câmera passa ao começar e ao guardar a vara. */
  dockView: { u: -1, v: 6, zoom: 1.2 },
  /** Primeira pessoa, na pesca: tela deitada (`wide`) e em pé (`tall`). Lente em graus, inclinação em radianos. */
  eyes: { fov: { wide: 54, tall: 74 }, pitch: { wide: -0.24, tall: -0.3 }, focus: 9, seconds: 1.5 },
  /** Quanto a câmera anda em volta de um cenário longe da ilha. */
  spotReach: 3,
  keyboardSpeed: 14,
} as const;
