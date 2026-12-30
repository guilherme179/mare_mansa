import { C, ground, oval } from './draw';

const pending = (turn: number): string => ground(C.grass, 50) + oval(32, 32, 10 + turn * 0.1, 10, C.wood);

/** Prêmios das festas. */
export const FESTIVAL_DRAWINGS = {
  lightraft: pending(20),
  puppet: pending(21),
  lanterntree: pending(22),
  cauldron: pending(23),
  bonfire: pending(24),
  kites: pending(25),
  flowerclock: pending(26),
  trophy: pending(27),
  seatree: pending(28),
};
