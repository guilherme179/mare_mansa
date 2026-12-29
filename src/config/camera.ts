export const CAMERA = {
  /** Azimute de 45° e elevação de atan(1/√2): isométrica verdadeira. */
  azimuth: Math.PI / 4,
  elevation: Math.atan(Math.SQRT1_2),
  distance: 80,
  /** Área mínima visível (unidades de mundo) com zoom 1. */
  viewHeight: 22,
  viewWidth: 20,
  zoom: { initial: 1.08, min: 0.75, max: 2.6, wheelSpeed: 0.0012, buttonStep: 1.25 },
  /** Limites do alvo da câmera, no plano da vila. */
  bounds: { minU: -12, maxU: 12, minV: -13, maxV: 6 },
  home: { u: 0, v: -1.8 },
  /** Quanto maior, mais rápido a câmera alcança o destino. */
  damping: 14,
  buildView: { u: 0, v: -5.5, zoom: 0.95 },
  fishingView: { u: -1, v: 6, zoom: 1.6 },
  keyboardSpeed: 14,
} as const;
