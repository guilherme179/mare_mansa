import { C, ground, oval } from './draw';

const pending = (turn: number): string => ground(C.grass, 50) + oval(32, 32, 10 + turn * 0.1, 10, C.wood);

/** Lembranças dos moradores. */
export const KEEPSAKE_DRAWINGS = {
  fairstall: pending(0),
  clayoven: pending(1),
  minilight: pending(2),
  crateboat: pending(3),
  windowbench: pending(4),
  shadetree: pending(5),
  porchset: pending(6),
};
