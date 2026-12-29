import type { BuildingId } from '../data/buildings';
import { PALETTE } from '../config/palette';
import type { ShapeBuilder } from '../render/ShapeBuilder';

/** Construções que chegam com as áreas novas. */
export type ExtraBuildingId = Extract<BuildingId, 'kiosk' | 'shipyard' | 'apiary' | 'observatory'>;

export const EXTRA_EAVES: Record<ExtraBuildingId, [number, number, number, number]> = {
  kiosk: [2, 2, 3, 3],
  shipyard: [2, 2, 3, 3],
  apiary: [2, 2, 3, 3],
  observatory: [2, 2, 3, 3],
};

// PROVISÓRIO: caixas coloridas até os modelos chegarem.
const block = (color: number) => (b: ShapeBuilder, level: number): void => {
  b.box([2.6, 1.6 + level * 0.6, 2], color, { at: [0, (1.6 + level * 0.6) / 2, 0] });
};

export const EXTRA_MODELS: Record<ExtraBuildingId, (b: ShapeBuilder, level: number) => void> = {
  kiosk: block(PALETTE.yellow),
  shipyard: block(PALETTE.blue),
  apiary: block(PALETTE.woodLight),
  observatory: block(PALETTE.white),
};
