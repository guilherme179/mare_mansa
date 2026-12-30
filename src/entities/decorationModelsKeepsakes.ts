import type { DecorationId } from '../data/decorations';
import type { ShapeBuilder } from '../render/ShapeBuilder';
import type { DecorationPose } from './decorationModels';

type Draw = (b: ShapeBuilder) => void;
export type KeepsakeId = Extract<DecorationId, 'fairstall' | 'clayoven' | 'minilight' | 'crateboat' | 'windowbench' | 'shadetree' | 'porchset'>;

const pending: Draw = (b) => void b.box([0.8, 0.8, 0.8], 0xd9b98a, { at: [0, 0.4, 0] });

/** Lembranças dos moradores. */
export const KEEPSAKE_DECORATIONS: Record<KeepsakeId, { body: Draw; moving?: [Draw, DecorationPose] }> = {
  fairstall: { body: pending },
  clayoven: { body: pending },
  minilight: { body: pending },
  crateboat: { body: pending },
  windowbench: { body: pending },
  shadetree: { body: pending },
  porchset: { body: pending },
};
