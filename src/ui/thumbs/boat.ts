import type { EXPEDITIONS } from '../../config/fishing';
import type { UpgradeId } from '../../data/upgrades';
import { C, INK, SHADE, ball, contactShadow, dot, flat, group, line, miniFish, placed, poly, sea, shape, sparkle, thumb, tone, tube } from './draw';

/** O barco da vila, de lado e navegando para a direita. A origem fica na linha d'água, no meio do casco. */
function boat(cargo = 0): string {
  const crates = [[6.5, -17.5], [15.5, -18.5], [11, -25.5]].slice(0, cargo)
    .map(([x, y]) => shape(`M${x} ${y}h8v7.5h-8Z`, C.woodLight, 'stroke-width="1.4"') + miniFish(x! + 4, y!, 0.36, C.fish, 0, 1)).join('');
  return (
    // Mastro com bandeirinha.
    tube('M4 -8V-33', C.wood, 1.8, 2.6) +
    shape('M4.8 -33L15 -29.5L4.8 -26Z', C.yellow, 'stroke-width="1.4"') +
    line('M4 -32L25 -12', INK, 1) +
    crates +
    // Cabine.
    shape('M-18 -8V-22H-2V-8Z', C.cream) + flat('M-6.5 -21V-9H-2.9V-21Z', SHADE, 0.2) +
    shape('M-15 -19h8v6h-8Z', C.glass, 'stroke-width="1.4"') + flat('M-14.2 -18.2h4l-4 3.8Z', '#e4f8fb') +
    shape('M-21 -25.5H1L-0.5 -21.5H-19.5Z', C.red) +
    // Casco em três faixas.
    shape('M-24 -10Q2 -6 28 -15Q26 -2 17 4H-19Q-24 -2 -24 -10Z', C.teal) +
    flat('M-23.2 -9.2Q2 -5 27 -14L25.5 -9.5Q2 -1 -23 -5Z', C.red) +
    flat('M-23 -5Q2 -1 25.5 -9.5L24 -6Q2 2 -22.3 -2.2Z', C.cream) +
    flat('M-21.5 0Q0 3 21 0L17 3.2H-18.7Z', SHADE, 0.25) +
    line('M-24 -10Q2 -6 28 -15', C.woodLight, 2)
  );
}

/** O mar passa na frente do casco. */
const sailing = (cargo: number, y = 47): string =>
  sea(48) +
  contactShadow(33, y + 5, 24, 3.6) +
  placed(boat(cargo), 31, y) +
  shape(`M4 ${y + 3}q4.5 -4 9 -.5q4.5 -4 9 -.5q4.5 -4 9 -.5q4.5 -4 9 -.5q4.5 -4 9 -.5q4 -3.5 10.5 0Q58 58 32 59Q8 58.5 4 ${y + 3}Z`, C.shallow, 'stroke="none" opacity=".96"') +
  line(`M5 ${y + 3}q4 -4 8 -.5q4.5 -4 9 -.5q4.5 -4 9 -.5q4.5 -4 9 -.5q4.5 -4 9 -.5q4 -3.5 9 0`, C.foam, 1.8) +
  line('M17 54.5q4 -2.5 8 0M37 55.5q4 -2.5 8 0', C.foam, 1.4, 0.8);

const cloud = (x: number, y: number, s = 1): string =>
  placed(shape('M-8 3C-12 3 -12 -2.5 -8 -2.5C-7 -7 0 -7.5 2 -4C6 -6 10 -3 8.5 0C10 3 7 3 6 3Z', '#ffffff', 'stroke="#8fb6c9"'), x, y, s, 0, 1.3);

const sun = (x: number, y: number, r: number): string =>
  line([0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
    const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
    return `M${(x + c * (r + 2.5)).toFixed(1)} ${(y + s * (r + 2.5)).toFixed(1)}L${(x + c * (r + 5)).toFixed(1)} ${(y + s * (r + 5)).toFixed(1)}`;
  }).join(''), '#e79a2c', 2) + ball(x, y, r, C.yellow, 'stroke="#c07a1c"') + dot(x - r * 0.3, y - r * 0.3, r * 0.4, '#ffe89e');

type ExpeditionId = (typeof EXPEDITIONS)[number]['id'];

const EXPEDITION_ART: Record<ExpeditionId, string> = {
  curta: sailing(0) + cloud(52, 13),
  media: sun(52, 14, 6) + sailing(2),
  longa:
    sun(53, 12, 5.5) + shape('M14 4a7.5 7.5 0 1 0 5.5 12.5a6.5 6.5 0 0 1 -5.5 -12.5Z', '#dfe6f5', 'stroke="#7f8db3" stroke-width="1.4"') +
    sailing(3),
};

/** O barco com a hora do dia: volta curta, manhã ou dia inteiro. */
export const expeditionIcon = (id: ExpeditionId): string => thumb(EXPEDITION_ART[id]);

/** Peças do barco; vara e molinete têm um desenho por nível em gear.ts. */
export type BoatPart = Exclude<UpgradeId, 'rod' | 'reel'>;

const blade = (rotate: number): string => group(shape('M0 -2C-5 -5 -5.5 -11 -1 -12.5C4 -12 5 -6 1 -2Z', C.yellow, 'stroke-width="1.5"'), `transform="translate(46 49) rotate(${rotate})"`);

const PARTS: Record<BoatPart, string> = {
  engine:
    sea(51) +
    // Suporte e cabo de direção.
    shape('M9 25h13v17h-6v-9h-7Z', C.iron) +
    tube('M24 21L6 15', C.iron, 2.6) + tube('M11 16.7L5 14.7', C.woodDark, 4, 2.6) +
    // Perna, quilha, torpedo e hélice.
    shape('M25 27H39V47H25Z', '#dfe4e7') + flat('M33 28V46H38.2V28Z', SHADE, 0.25) +
    shape('M27 50L31 60H36L38 50Z', '#c9d0d5') +
    shape('M20 39H43V42.5H20Z', '#dfe4e7', 'stroke-width="1.4"') +
    shape('M22 49Q24 45.5 31 45.5H43V53H31Q24 53 22 49Z', '#dfe4e7') + flat('M23.5 50Q32 50.5 42.2 49.5V52.2H31Q25.5 52.2 23.5 50Z', SHADE, 0.22) +
    [0, 120, 240].map(blade).join('') + ball(46, 49, 3, C.iron) +
    // Capô vermelho.
    shape('M18 27V15Q18 5 29 5H38Q50 5 50 17V27Q50 31 46 31H22Q18 31 18 27Z', C.red) +
    flat('M42 6.5Q49 9 49 17V27Q49 30 46 30H41Q44 18 42 6.5Z', SHADE, 0.28) +
    flat('M21 17Q21 8 30 8H36Q27 10 25.5 20H21Z', '#ff9d84') +
    shape('M18.5 21.5H49.5V26H18.5Z', C.cream, 'stroke-width="1.3"') +
    line('M31 12.5h9M31 16h9', tone(C.red, -0.45), 1.6) +
    line('M7 56q5 -4 10 0M26 58.5q5 -4 10 0M47 57q4 -3 8 0', C.foam, 2),
  hold:
    sea(50) +
    // Escotilha aberta no convés, cheia de peixe no gelo.
    shape(poly([4, 38], [31, 25], [60, 36], [33, 51]), C.woodLight) +
    shape(poly([4, 38], [33, 51], [33, 58], [4, 44.5]), C.wood) + shape(poly([33, 51], [60, 36], [60, 42.5], [33, 58]), tone(C.wood, -0.32)) +
    line('M11 34.7L40 47.2M18 31.3L47 43.3M24.5 28.2L53.5 39.7', tone(C.woodLight, -0.3), 1) +
    shape(poly([13, 37], [31, 28.5], [51, 36.5], [33, 46]), tone(C.woodDark, -0.35)) +
    shape('M15.5 36.5Q17 31 22 32Q24 26 30 28.5Q36 25 40 30.5Q46 29.5 48.5 36.5L33 44.5Z', '#e6f7fb', 'stroke-width="1.2"') +
    miniFish(24, 32, 0.95, C.fish, -32, 1.4) + miniFish(40, 31.5, 0.95, C.pink, 200, 1.4) + miniFish(32, 36.5, 1.05, C.yellow, 12, 1.4) +
    // Tampa levantada.
    shape(poly([13, 37], [31, 28.5], [27, 7], [8, 14.5]), C.wood) + flat(poly([11, 17], [25, 11.3], [28, 26.8], [15, 33]), tone(C.wood, 0.22)) +
    line('M17.5 14.8L21 30', tone(C.wood, -0.3), 1.2) + line('M13.5 26L27 20', C.cream, 2.2) +
    ball(18.5, 18.3, 1.7, C.iron, 'stroke-width="1.2"'),
};

export const boatPartIcon = (id: BoatPart): string => thumb(PARTS[id]);

/** De volta, com a carga toda. */
export const RETURN_ICON = thumb(sailing(3) + sparkle(53, 14, 6));
