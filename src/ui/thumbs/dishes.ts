import type { DishId, FishGroup } from '../../data/dishes';
import { C, INK, SHADE, ball, contactShadow, dot, flat, line, miniFish, oval, placed, shape, sparkle, thumb, tone, tube } from './draw';
import { HERB, limeSlice, sprig, steam, tomato } from './food';

const CLAY = '#c96f45';
const FRIED = '#e79a35';
const ROOT = '#fbe9b4';

/** Panela ou tigela: corpo, luz, sombra e o que tem dentro. */
function vessel(y: number, rx: number, ry: number, h: number, foot: number, color: string, inside: string): string {
  const [l, r] = [32 - rx, 32 + rx];
  // O fundo continua a curva da lateral, sem quina.
  const low = y + h - (ry * 2.7) / foot;
  return (
    shape(`M${l} ${y}C${l} ${y + h * 0.7} ${32 - foot - 6} ${low.toFixed(1)} ${32 - foot} ${y + h}Q32 ${y + h + ry * 0.45} ${32 + foot} ${y + h}C${32 + foot + 6} ${low.toFixed(1)} ${r} ${y + h * 0.7} ${r} ${y}Z`, color) +
    flat(`M${r - 1} ${y + 2}C${r - 1} ${y + h * 0.7} ${32 + foot + 4} ${y + h - 0.5} ${32 + foot - 2} ${y + h}C${32 + foot} ${y + h * 0.7} ${r - 9} ${y + h * 0.6} ${r - 8} ${y + ry * 0.6}Z`, SHADE, 0.26) +
    line(`M${l + 4.5} ${y + ry * 0.8 + 3}Q${l + 6} ${y + h * 0.65} ${l + 10} ${y + h * 0.8}`, tone(color, 0.45), 2.6) +
    oval(32, y, rx, ry, tone(color, 0.3)) +
    oval(32, y + 0.6, rx - 3, ry - 2, inside, 'stroke-width="1.3"')
  );
}

/** Pedaço de tomate ou pimentão mergulhado no molho. */
const chunk = (x: number, y: number, color: string, rotate = 0, s = 1): string =>
  placed(shape('M-4.5 -1.5Q-3 -4 1 -3.5Q5 -3 4.5 .5Q4 3.5 -.5 3.2Q-5 3 -4.5 -1.5Z', color) + flat('M-3 -1.2Q-1.5 -2.8 1.5 -2.4Q-.5 -1.4 -1.8 .2Z', tone(color, 0.6)), x, y, s, rotate, 1.2);
const chips = (points: readonly (readonly [number, number])[], color = HERB): string =>
  points.map(([x, y], i) => `<path d="M${x - 1.8} ${y}q1.8 -2.2 3.6 0q-1.8 2.2 -3.6 0Z" fill="${color}" stroke="none"${i % 2 ? ` transform="rotate(55 ${x} ${y})"` : ''}/>`).join('');
const onion = (x: number, y: number, r: number, rotate = 0): string =>
  placed(line('M-6 0A6 3.6 0 1 1 4 2.8', INK, 3.6) + line('M-6 0A6 3.6 0 1 1 4 2.8', '#c77fb0', 1.9), x, y, r, rotate);

/** Sardinha frita. */
const friedFish = (x: number, y: number, scale: number, rotate: number): string =>
  placed(
    shape('M-15 .5C-10 -7 3 -6.5 9 -1.5L16 -6Q13.5 0 16 6L9 2C3 6.5 -10 7 -15 .5Z', FRIED) +
      flat('M-13 2C-8 6 3 5.5 9 1.5C3 3 -7 3.5 -13 2Z', '#a9591f', 0.75) + flat('M-10 -2.5C-5 -5.5 2 -4.5 6 -2C1 -2.8 -5 -3 -10 -2.5Z', '#ffd884') +
      line('M-4.5 -3L-6.5 2.5M0 -3.5L-2 3M4.5 -2.5L3 2.5', '#a4521c', 1.3) + dot(-10.5, -0.8, 1.2, INK),
    x, y, scale, rotate, 1.4,
  );

const steak = (x: number, y: number, scale: number, rotate = 0, flesh = '#fff3e6'): string =>
  placed(
    shape('M0 -9C8 -10 14 -5 13 2C12.5 8 9 11 6.5 8C5 5 3 3.5 0 3.5C-3 3.5 -5 5 -6.5 8C-9 11 -12.5 8 -13 2C-14 -5 -8 -10 0 -9Z', '#7d9db0') +
      flat('M0 -7C7 -8 11.6 -4 11 2C10.5 6 9 8 7.8 6.5C6 3 3.5 1.8 0 1.8C-3.5 1.8 -6 3 -7.8 6.5C-9 8 -10.5 6 -11 2C-11.6 -4 -7 -8 0 -7Z', flesh) +
      line('M-3.5 -4.5Q-8 -3 -8.5 2M3.5 -4.5Q8 -3 8.5 2', '#eeb39c', 1.3) + dot(0, -2.2, 2, '#e39a86') + dot(0, -2.2, 0.9, '#fff6ea') + line('M0 -6.5V-4.6', '#eeb39c', 1.1),
    x, y, scale, rotate,
  );

function escabeche(): string {
  return (
    contactShadow(34, 47, 30, 11) +
    oval(32, 40, 30, 17.5, tone(C.white, -0.1)) + oval(32, 38, 30, 17.5, C.white) + oval(32, 38, 26.5, 14.6, 'none', `stroke="${C.blue}" stroke-width="1.6"`) +
    shape('M9 40C8 31 20 26 32 27C45 26 56 31 55 39C54 47 43 50 31 49.5C19 50 10 47 9 40Z', '#e2603a', 'stroke-width="1.3"') +
    friedFish(34, 28.5, 1.15, -7) + friedFish(31, 41.5, 1.3, -7) +
    onion(40, 35, 0.85, 10) +
    chunk(31, 35, C.red, -8, 1.1) + chunk(45.5, 47, C.red, -10, 1.05) + chunk(33.5, 49.5, C.red, 0, 1.1) + chunk(13, 35, C.red, -20, 1.05) + chunk(23.5, 49, '#f3b53a', 8, 0.95) +
    chips([[46, 36], [15, 45], [40, 49], [26, 31], [35, 41], [38, 28]])
  );
}

const caldo = (): string =>
  contactShadow(32, 58, 21, 4) +
  steam(23, 21, 15) + steam(33, 17, 15) + steam(43, 21, 15) +
  // Caneca de ágata, com a borda azul.
  tube('M49 33C61 30 62 47 47 48', C.white, 3.4, 3) +
  shape('M11 27L15 53Q16 58 31 58Q46 58 47 53L51 27Z', C.white) +
  flat('M50 30L46.5 53Q45 57 34 57.2Q41 52 42 34Z', SHADE, 0.2) + line('M16.5 38L18.6 51', '#ffffff', 2.6) +
  miniFish(29, 45.5, 0.95, C.blue, 0, 1.2) +
  oval(31, 27, 20, 8, C.blue) + oval(31, 27.4, 17, 5.9, '#f2a63c', 'stroke-width="1.3"') +
  dot(27, 26.4, 9, '#ffc766', 2.6) + chunk(36, 27.5, '#fff1df', 8) + chunk(24, 27.5, C.red, -8, 0.9) + chips([[30, 25], [42, 27.5], [30.5, 30.8], [18.5, 27]]);

const pirao = (): string =>
  contactShadow(32, 55, 25, 5) + steam(17, 23, 13) +
  vessel(36, 28, 11, 20, 13, CLAY, '#e0b878') +
  // O pirão sobe grosso no meio, com a marca da colher.
  shape('M8 37C10 30 16 30 20 26C24 21 38 20 43 26C47 30 54 30 56 37C51 45 13 45 8 37Z', '#eecb8c', 'stroke-width="1.4"') +
  flat('M55 37C51 44 34 44.5 24 42.5C38 42 46 38 47 31C50 32 54 33.5 55 37Z', '#b9813f', 0.4) +
  flat('M14 33C19 31.5 21 27.5 25 25.5C30 23.5 36 23.8 39 26C32 26 27 30 14 33Z', '#fff0c4') +
  line('M19 38.5Q30 41.5 39 37Q45 33 38 30.5Q31 29.5 29 33', '#b9813f', 1.5) +
  tube('M41 29L55 9', C.woodLight, 3.2) + oval(56, 8, 3, 3.6, C.woodLight, 'transform="rotate(35 56 8)" stroke-width="1.4"') +
  shape('M35 30Q38 24 44 27Q45 33 40 35Q35 35 35 30Z', '#f6d79b', 'stroke="none"') +
  chips([[22, 34], [31, 27.5], [46, 37], [16, 37], [33, 36]]);

/** Tira empanada e palito de mandioca, em pé no cesto. */
const strip = (x: number, y: number, rotate: number, s = 1): string =>
  placed(
    shape('M-4 14C-6 5 -5.5 -6 -4 -11Q-1 -15 3 -12Q6 -5 4.5 3Q5 10 3.5 14Z', FRIED) + flat('M-2.5 -10C-4 -4 -3.5 3 -3 8C-1 3 -1.5 -4 .5 -10Z', '#ffd27a') +
      dot(2, -5, 1, '#b5651f') + dot(1.5, 2, 1.1, '#b5651f') + dot(3, -1.5, 0.8, '#b5651f'),
    x, y, s, rotate, 1.5,
  );
/** Isca com o rabinho do peixe de fora. */
const tailed = (x: number, y: number, rotate: number, s = 1): string =>
  placed(shape('M-1.5 -10L-6 -18Q0 -16 6 -18L2 -10Z', '#c9742a'), x, y, s, rotate, 1.5) + strip(x, y, rotate, s);
const stick = (x: number, y: number, rotate: number): string =>
  placed(shape('M-3.4 14V-10L-1 -12.5H3.4V14Z', ROOT) + flat('M1 -11.5H3V14H1Z', '#dba94c', 0.75) + line('M-3 -10H1', '#e2b860', 1), x, y, 1, rotate, 1.4);

const isca = (): string =>
  contactShadow(33, 57, 23, 4) +
  stick(17, 24, -24) + stick(28, 18, -6) + stick(41, 18, 10) + stick(50, 26, 28) +
  tailed(21, 24, -16) + tailed(35, 22, 3, 1.1) + tailed(46, 26, 20) +
  stick(28, 27, -10) + strip(16, 30, -30, 0.85) + stick(41, 28, 14) +
  // Papel xadrez por dentro do cesto.
  shape('M6 34L13 30L18 35L25 31L32 36L39 31L46 35L51 30L58 34L52 45H12Z', C.white, 'stroke-width="1.4"') +
  line('M12 33L16 40M20 34L22 41M32 36V42M44 34L42 41M52 33L48 40', C.red, 2.4) +
  shape('M7 38Q32 46 57 38L52 55Q32 61.5 12 55Z', C.woodLight) + flat('M56 38.5L51.5 55Q47 56.6 41 57.6Q46 50 47 40.6Z', SHADE, 0.24) +
  line('M9 45Q32 53 55 45M10.5 50.5Q32 58 53.5 50.5M18 41.5L20 57M27 43L28 58.4M37 43L36 58.4M46 41.5L44 57', tone(C.woodLight, -0.38), 1.3) +
  limeSlice(50, 47, 9, 1);

const cube = (x: number, y: number, rotate = 0): string =>
  placed(shape('M-5 -2.5L0 -5L5.5 -2.8V2.6L0 5.4L-5 2.8Z', '#fffaf3') + flat('M0 -.3L5 -2.5V2.4L0 5Z', '#f0b9a8') + line('M-4.8 -2.4L0 -.2L5.2 -2.7', '#f2cfc2', 1), x, y, 1, rotate, 1.3);

const ceviche = (): string =>
  contactShadow(32, 58.5, 17, 3) +
  oval(32, 57, 14, 3.8, '#c4e9f2') + shape('M28.5 46H35.5L36.5 56Q32 57.5 27.5 56Z', '#c4e9f2') +
  limeSlice(50, 18, 10.5) +
  // Montinho por cima da taça.
  cube(20, 24, -8) + cube(31, 18, 6) + cube(42, 25, 10) + onion(24, 16, 0.9, -30) + sprig(38, 13, 0.95, 18) + cube(28, 26) + cube(37, 27, -14) + onion(38, 20, 0.8, 20) +
  shape('M7 26C8 41 19 48 32 48C45 48 56 41 57 26Q32 36 7 26Z', '#d3f1f6') +
  flat('M11 31C14 41 22 45.5 32 45.5C42 45.5 50 41 53 31Q32 39 11 31Z', '#d8ec9c') +
  dot(20, 36, 3.4, '#fffaf3', 2.6) + dot(29, 40.5, 3.8, '#fffaf3', 2.6) + dot(41, 38.5, 3.8, '#fffaf3', 2.6) + line('M23 41q3 -3 6 -4M34 42q4 0 6 -3M45 35q2 0 3 -2', '#c77fb0', 1.8) + chips([[25, 36.5], [35, 38], [46, 38.5], [16.5, 34]]) +
  flat('M55 29C53 41 44 46.5 34 47C44 43 49 37 50.5 30.5Z', '#3f8fae', 0.25) + line('M11.5 31Q13.5 38 19 42', '#ffffff', 2.2) +
  line('M7 26Q32 36 57 26', '#ffffff', 1.2, 0.9);

const MOQUECA_POT = '#5b4a4c';
const ears = (y: number, color: string, w = 3.6): string => tube(`M8 ${y}C2.5 ${y - 2} 2.5 ${y + 9} 9 ${y + 8}M56 ${y}C61.5 ${y - 2} 61.5 ${y + 9} 55 ${y + 8}`, color, w, 2.8);

const moqueca = (): string =>
  contactShadow(33, 56, 26, 5) + ears(33, MOQUECA_POT) +
  vessel(32, 26.5, 15, 23, 16, MOQUECA_POT, '#f0862b') +
  dot(27, 30, 17, '#ffa844', 8) + line('M12 35Q18 42 31 43Q46 43 51 36', '#ffe3b0', 2) +
  chunk(28, 21.5, C.red, -8, 1.1) + chunk(38, 20.5, '#f5c63c', 6) +
  steak(43.5, 27.5, 0.68, 8) + steak(24, 30, 0.95, -6) +
  chunk(37, 38.5, C.red, 6, 1.3) + chunk(24, 40.5, '#6fae3a', -6, 0.9) +
  sprig(47, 37, 0.95, 35) + chips([[34, 26], [12, 28], [30.5, 42], [52, 28], [33, 32]]);

const fritter = (x: number, y: number, r = 9): string =>
  placed(
    shape('M-8 -3C-7 -8 -2 -9.5 2 -8.5C7 -8 9.5 -3 8.5 2C8 7 3 9 -1.5 8.5C-7 8.5 -10 3 -8 -3Z', '#dd8c2e') + flat('M7 -5C8 2 3 7 -5 6.5C-1 9.5 7 8 8 2C9 0 8.5 -4 7 -5Z', '#8f4418', 0.5) +
      dot(-2.5, -3.8, 3.4, '#ffcf73', 2.5) + dot(2, 1, 1, '#a75a1f') + dot(-4, 2.5, 0.9, '#a75a1f') + dot(4, -4, 0.8, '#a75a1f') + chips([[-0.5, 4.5], [4.8, -0.5]]),
    x, y, r / 9, 0, 1.5,
  );

const bolinho = (): string =>
  contactShadow(33, 55, 27, 6) +
  // Tábua com cabo.
  shape('M5 42Q5 37 11 35L30 30Q34 29 39 30L48 32.5L56 27Q61 25 62 29Q62 32 58 34L55 37Q58 39 57 42L55 46Q52 51 45 53L30 57Q24 58 18 55L8 50Q5 48 5 42Z', tone(C.wood, -0.2)) +
  shape('M5 41Q5 37 11 35L30 30Q34 29 39 30L48 32.5L56 27Q61 25 62 29Q62 32 58 34L55 37Q58 40 54 44Q51 48 45 49L30 53Q24 54 18 51L8 46Q5 44 5 41Z', C.woodLight) +
  line('M13 41L32 35M16 46L24 43.5M38 48.5L49 45', tone(C.woodLight, -0.25), 1.1) + dot(58, 29.5, 1.4, INK) +
  fritter(17, 32) + fritter(32, 29.5) + fritter(24.5, 19) + fritter(24.5, 41, 9.6) +
  // Potinho de molho.
  shape('M35 40Q35 51 45 51Q55 51 55 40Z', C.teal) + flat('M54 42Q53 50 45 50.5Q50 47 50 42Z', SHADE, 0.25) + oval(45, 40, 10, 4.4, tone(C.teal, 0.35)) + oval(45, 40.4, 7.6, 2.9, '#e2502f', 'stroke-width="1.2"') + dot(42.5, 39.8, 2.4, '#ff9a6b', 0.9) +
  sprig(10, 45, 0.95, -30);

const caldeirada = (): string =>
  contactShadow(33, 58, 27, 4.5) + steam(36, 21, 15) + steam(5.5, 22, 14, 2) +
  ears(36, C.yellow) +
  vessel(35, 27, 12.5, 22, 18, C.blue, '#d9472b') +
  line('M6 41.5Q9 49.5 32 50.5Q55 49.5 58 41.5', C.cream, 2.4) +
  dot(28, 34.5, 19, '#f0693a', 7) +
  // Rabo e cabeça da garoupa saem do caldo.
  shape('M40 34C41 26 44 20 43 11C47 7 57 8 60 13C57 15 55 18 56 21C51 24 52 30 52 35Z', '#c95f3b') + line('M47 11L48 19M52 11L50.5 19M56.5 13L53 20', '#8d3420', 1.2) + flat('M43 33C44 27 47 23 46 17C49 22 47 28 48 34Z', '#ef9a68') +
  shape('M10 34C8 24 11 14 20 8C28 11 33 20 32 35Q21 40 10 34Z', '#c95f3b') + flat('M12 33C11 25 13 17 19 11.5C17 20 17 28 20 36Q15 35.5 12 33Z', '#f6b98a') +
  line('M22 9L20 17Q17 18 15.5 16', INK, 1.2) + line('M31 27Q25 25 20 30', '#8d3420', 1.4) + ball(23.5, 20, 3, '#fffdf4', 'stroke-width="1.2"') + dot(23.7, 19.7, 1.6, INK) + dot(27, 25, 1, '#8d3420') + dot(28.5, 30.5, 1, '#8d3420') +
  tomato(36, 34, 0.6, 1.4) + limeSlice(17, 38, 6.5, 0.8, -10) + placed(shape('M-6 -2.5L4 -4L7 0L-3 4Z', ROOT) + flat('M-3 1.5L6 -.8L7 0L-3 4Z', '#dba94c', 0.7), 47, 38, 1.1, 0, 1.3) +
  chunk(28.5, 41.5, C.red, 0, 1.05) + sprig(37, 41.5, 0.85, 60) + chips([[24, 36.5], [54, 35]]);

const DISHES: Record<DishId, string> = {
  escabeche: escabeche(),
  caldo: caldo(),
  pirao: pirao(),
  'isca-frita': isca(),
  ceviche: ceviche(),
  moqueca: moqueca(),
  bolinho: bolinho(),
  caldeirada: caldeirada(),
};

/** Prato pronto da Cozinha. */
export const dishIcon = (id: DishId): string => thumb(DISHES[id]);

const LID = shape('M12 21.5Q14 14 32 14Q50 14 52 21.5Q32 24.5 12 21.5Z', tone(C.teal, 0.28)) + flat('M18 19Q22 16 31 15.8Q24 17.5 18 19Z', '#e4f8f0') + ball(32, 12, 2.8, C.yellow, 'stroke-width="1.4"');

/** Fogão de barro com a panela em cima; aceso, tem fogo e o caldo solta vapor. */
function stove(lit: boolean): string {
  const fire = lit
    ? shape('M23.5 57C20 52 24.5 50.5 25 45.5C29 47 29 49.5 30.5 50.5C32 48.5 32 46 34.5 44C36 49 42.5 51 39 57Z', '#f08a2c', 'stroke-width="1.2"') + flat('M27 57C25.5 53.5 28.5 52.5 29 51C31 53 33 52 34.5 49.5C35 52.5 37.5 54 36 57Z', '#ffe07a')
    : line('M24 56L38 52.5M25 52.5L39 56', INK, 4.6) + line('M24 56L38 52.5M25 52.5L39 56', C.wood, 2.4);
  return (
    contactShadow(34, 58, 28, 4) +
    shape('M7 38L10 57Q32 61 54 57L57 38Z', CLAY) + flat('M56 40L53.5 57Q48 58.4 44 58.6Q48 50 47.5 40Z', SHADE, 0.24) +
    line('M12.5 45L13.8 53', tone(CLAY, 0.35), 1.6) +
    shape('M20 57V51Q20 43 31.5 43Q43 43 43 51V57Q32 59 20 57Z', tone(C.woodDark, -0.5)) + fire +
    shape('M4 36Q4 33 8 33H56Q60 33 60 36V38Q60 41 56 41H8Q4 41 4 38Z', tone(CLAY, 0.3)) + flat('M46 33.8H56Q59.2 33.8 59.2 36V38Q59.2 40.2 56 40.2H46Z', SHADE, 0.2) +
    // Panela.
    tube('M15 25H10V29H15M49 25H54V29H49', C.iron, 2, 2.4) +
    shape('M14 21.5H50V31Q50 36 44 36H20Q14 36 14 31Z', C.teal) + flat('M49 22V31Q49 35.2 44 35.2H36Q43 32 43 22Z', SHADE, 0.25) + line('M18.5 27V31', tone(C.teal, 0.5), 2.4) +
    (lit
      ? oval(32, 21.5, 18, 5, tone(C.teal, 0.35)) + oval(32, 21.9, 15.2, 3.4, '#f08a35', 'stroke-width="1.3"') + dot(27, 21.3, 6, '#ffc46b', 1.4) + steam(22, 18, 13) + steam(32, 17.5, 15) + steam(42, 18, 13)
      : LID)
  );
}

export const STOVE_ICON = thumb(stove(false));
export const COOKING_ICON = thumb(stove(true));

const GROUPS: Record<FishGroup, string> = {
  pequeno: contactShadow(33, 54, 20, 3) + miniFish(35, 18, 2, C.fish, -8, 2) + miniFish(29, 39, 2.15, '#6f9dc0', -8, 2),
  posta: contactShadow(33, 52, 26, 5) + placed(shape('M0 -9C8 -10 14 -5 13 2C12.5 8 9 11 6.5 8C5 5 3 3.5 0 3.5C-3 3.5 -5 5 -6.5 8C-9 11 -12.5 8 -13 2C-14 -5 -8 -10 0 -9Z', '#5d8198'), 32, 34, 2.15, 0, 2) + steak(32, 29, 2.15, 0, '#ffd9c7'),
  nobre:
    contactShadow(32, 56, 25, 4) +
    placed(
      shape('M8 -8L10 -17L16 -11L20 -17L24 -10L29 -13L31 -5Z', '#a9452b') + shape('M41 0C47 -4 50 -10 56 -9Q61 0 56 10C50 10 46 5 41 2Z', '#a9452b') +
        shape('M0 1C6 -14 30 -14 43 -1C32 15 10 16 0 1Z', '#d5663f') + flat('M2 3C12 9 30 8 41 0C31 13.5 11 14 2 3Z', '#f9cd9f') +
        shape('M20 3C25 1 30 4 30 9C25 10 21 8 20 3Z', '#a9452b', 'stroke-width="1.6"') + dot(22, -6, 2, '#8d3420') + dot(29, -4, 2, '#8d3420') + dot(35, -1.5, 1.5, '#8d3420') +
        line('M15 -8Q18 0 14.5 8', '#8d3420', 1.8) + ball(9, -2, 3.2, '#fffdf4', 'stroke-width="1.4"') + dot(8.8, -2, 1.8, INK),
      3, 40, 1, -4, 2,
    ) + sparkle(10, 13, 7, '#ffd45e') + sparkle(53, 13, 5, '#ffd45e'),
};

/** Grupo de peixe pedido na receita; também vai pequeno, no meio do texto. */
export const fishGroupIcon = (group: FishGroup): string => thumb(GROUPS[group]);
