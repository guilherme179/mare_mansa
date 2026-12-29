import { PALETTE } from '../config/palette';
import type { DecorationId } from '../data/decorations';
import type { ShapeBuilder } from '../render/ShapeBuilder';
import type { DecorationPose } from './decorationModels';

type Draw = (b: ShapeBuilder) => void;
export type ExtraDecorationId = Extract<DecorationId, 'hammock' | 'balloon' | 'compass'>;

// PROVISÓRIO: formas simples até os modelos chegarem.
export const EXTRA_DECORATIONS: Record<ExtraDecorationId, { body: Draw; moving?: [Draw, DecorationPose] }> = {
  hammock: { body: (b) => b.box([2.4, 0.2, 0.7], PALETTE.red, { at: [0, 0.7, 0] }) },
  balloon: { body: (b) => b.sphere(1, PALETTE.red, { at: [0, 2.6, 0] }).box([0.7, 0.6, 0.7], PALETTE.wood, { at: [0, 0.3, 0] }) },
  compass: { body: (b) => b.cylinder(1.5, 1.6, 0.2, PALETTE.stone, { at: [0, 0.1, 0] }) },
};
