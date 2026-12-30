import type { DecorationId } from '../data/decorations';
import type { ShapeBuilder } from '../render/ShapeBuilder';
import type { DecorationPose } from './decorationModels';

type Draw = (b: ShapeBuilder) => void;
export type PrizeId = Extract<DecorationId, 'lightraft' | 'puppet' | 'lanterntree' | 'cauldron' | 'bonfire' | 'kites' | 'flowerclock' | 'trophy' | 'seatree'>;

const pending: Draw = (b) => void b.box([0.8, 0.8, 0.8], 0xd9b98a, { at: [0, 0.4, 0] });

/** Prêmios das festas. */
export const FESTIVAL_DECORATIONS: Record<PrizeId, { body: Draw; moving?: [Draw, DecorationPose] }> = {
  lightraft: { body: pending },
  puppet: { body: pending },
  lanterntree: { body: pending },
  cauldron: { body: pending },
  bonfire: { body: pending },
  kites: { body: pending },
  flowerclock: { body: pending },
  trophy: { body: pending },
  seatree: { body: pending },
};
