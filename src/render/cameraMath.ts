/** Matemática pura da câmera, no plano da vila (u = direita da tela, v = para a câmera). */
export interface Ground {
  u: number;
  v: number;
}

export interface Bounds {
  minU: number;
  maxU: number;
  minV: number;
  maxV: number;
}

export const clamp = (x: number, min: number, max: number): number => Math.min(max, Math.max(min, x));

export const clampToBounds = (p: Ground, b: Bounds): Ground => ({
  u: clamp(p.u, b.minU, b.maxU),
  v: clamp(p.v, b.minV, b.maxV),
});

/** Altura visível no zoom 1: garante largura mínima em telas estreitas. */
export const baseViewHeight = (aspect: number, minHeight: number, minWidth: number): number =>
  Math.max(minHeight, minWidth / aspect);

/** Converte um deslocamento na tela (px) em deslocamento no chão. */
export function screenToGround(dx: number, dy: number, unitsPerPixel: number, elevation: number): Ground {
  return { u: dx * unitsPerPixel, v: (dy * unitsPerPixel) / Math.sin(elevation) };
}

/** Novo alvo que mantém fixo, na tela, o ponto do chão sob o cursor durante o zoom. */
export function zoomAnchor(target: Ground, cursorOffset: Ground, oldZoom: number, newZoom: number): Ground {
  const k = 1 - oldZoom / newZoom;
  return { u: target.u + cursorOffset.u * k, v: target.v + cursorOffset.v * k };
}
