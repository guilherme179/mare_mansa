import type { RegionId } from '../../data/fish';
import { C, oval, sea, thumb } from './draw';

const pending = (turn: number): string => sea(40) + oval(32, 24, 8 + turn, 8, C.woodLight);

const DRAWINGS: Record<RegionId, string> = {
  'costa-rasa': pending(0),
  recife: pending(1),
  'aguas-profundas': pending(2),
  'mar-aberto': pending(3),
  'ilha-tropical': pending(4),
};

/** Cartão-postal de cada mar. */
export const seaIcon = (id: RegionId): string => thumb(DRAWINGS[id]);
