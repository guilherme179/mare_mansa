import { describe, expect, it } from 'vitest';
import { CAMERA } from '../src/config/camera';
import { baseViewHeight, clampToBounds, screenToGround, zoomAnchor } from '../src/render/cameraMath';

describe('câmera', () => {
  it('limita o alvo à área jogável', () => {
    expect(clampToBounds({ u: 999, v: -999 }, CAMERA.bounds)).toEqual({ u: CAMERA.bounds.maxU, v: CAMERA.bounds.minV });
  });

  it('amplia a altura visível em telas estreitas', () => {
    expect(baseViewHeight(2, 22, 30)).toBe(22);
    expect(baseViewHeight(0.5, 22, 30)).toBe(60);
  });

  it('compensa a inclinação no eixo vertical', () => {
    const move = screenToGround(10, 10, 0.1, CAMERA.elevation);
    expect(move.u).toBeCloseTo(1);
    expect(move.v).toBeCloseTo(Math.sqrt(3));
  });

  it('mantém o ponto sob o cursor durante o zoom', () => {
    const offset = { u: 6, v: -4 };
    const next = zoomAnchor({ u: 1, v: 1 }, offset, 1, 2);
    // o ponto (alvo + offset/zoom) não muda
    expect(next.u + offset.u / 2).toBeCloseTo(1 + offset.u);
    expect(next.v + offset.v / 2).toBeCloseTo(1 + offset.v);
  });
});
