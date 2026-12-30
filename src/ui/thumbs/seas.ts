import type { RegionId } from '../../data/fish';
import { blooms, bush, palm } from './decorationsExtra';
import { C, INK, SHADE, ball, contactShadow, dot, flat, ground, line, miniFish, oval, placed, shape, sparkle, thumb, tone, tube, xy } from './draw';
import { box, view } from './house';

/** Nuvem baixinha, de barriga reta. */
const cloud = (x: number, y: number, s: number): string =>
  placed(shape('M-9 4C-13 4 -13 -2 -8.4 -2C-8 -7 -1 -8 1 -4C4 -7 9 -4.4 8 -1C12 -1 12 4 8.6 4Z', C.white) + flat('M-9 3.4C-6 2 4 2.4 9.6 .6C10.4 2.4 9.6 3.4 8.6 3.4Z', SHADE, 0.14), x, y, s, 0, 1.4);

/** Gaivota de asas abertas. */
const gull = (x: number, y: number, s: number): string =>
  placed(shape('M0 1.6C-2 -2 -6 -3.4 -10 -1.6C-6.4 -1 -4 1 -2 4C-1 5.4 1 5.4 2 4C4 1 6.4 -1 10 -1.6C6 -3.4 2 -2 0 1.6Z', C.white), x, y, s, 0, 1.2);

/** Coluna de água cortada: a parede da frente mostra o fundo. `inside` fica atrás da superfície. */
function column(top: number, base: number, wall: string, surface: string, inside: string): string {
  const side = `M3 ${top}V${base}A29 9 0 0 0 61 ${base}V${top}Z`;
  return (
    flat(side, wall) + inside + flat(`M52 ${top}V${base + 6.4}Q58 ${base + 4.6} 61 ${base}V${top}Z`, SHADE, 0.16) + flat(`M5.4 ${top + 4}V${base + 2}Q6.6 ${base + 3.6} 8.4 ${base + 4.6}V${top + 6}Z`, '#ffffff', 0.35) +
    shape(side, 'none') + oval(32, top, 29, 9, surface)
  );
}

function shore(): string {
  const v = view(4, 29, 0.86);
  const post = (x: number, z: number, top: number): string => tube(`M${xy(v(x, top, z))}L${xy(v(x, -9, z))}`, C.wood, 2.4, 2.4) + line(`M${xy(v(x - 2.8, -9, z))}q2.8 2.4 5.6 0`, C.foam, 1.5);
  const rope = `M${xy(v(9, 7))}Q${xy(v(16, 2.5))} ${xy(v(23, 7))}Q${xy(v(30, 2.5))} ${xy(v(37, 7))}`;
  return (
    ground(C.shallow, 45, 31, 14) +
    // Praia no canto, de onde sai o cais.
    flat('M1 45A31 14 0 0 1 25 31.3C24 35 20 36 17 39C14 42 10 41 7 45C5.4 47 3.6 49 2.4 49Q1 47 1 45Z', C.sand) + line('M25 31.4C24 35 20 36 17 39C14 42 10 41 7 45C5.4 47 4.6 49.6 3 50', C.foam, 2) +
    line('M12 50q3.4 -2.6 6.8 0M23 55q3 -2.4 6 0M53 39q2.4 -2 4.8 0M24 46.6q2 -1.6 4 0', C.foam, 1.7) +
    flat(`M${xy(v(4, -9))}L${xy(v(41, -9))}L${xy(v(45, -9, 9))}L${xy(v(8, -9, 9))}Z`, C.deep, 0.4) +
    post(24, 11, 0) + post(37, 11, 9) +
    box(v, [0, 0, 0], [39, 3, 11], C.woodLight) + line([6.5, 13, 19.5, 26, 32.5].map((x) => `M${xy(v(x, 3))}L${xy(v(x, 3, 11))}`).join(''), tone(C.woodLight, -0.36), 1.1) +
    post(9, 0, 8) + post(23, 0, 8) + post(37, 0, 8) +
    line(rope, INK, 2.8) + line(rope, C.rope, 1.3) +
    // Boia de sinal balançando na frente.
    oval(46, 51.6, 11, 3.4, 'none', `stroke="${C.foam}" stroke-width="1.7"`) +
    placed(
      tube('M0 -15V-19', C.iron, 1.2, 2) + ball(0, -20.4, 2.4, C.yellow, 'stroke-width="1.3"') +
        shape('M-3 -15H3L6.6 0H-6.6Z', C.red) + flat('M-4.4 -9.4H4.4L5.6 -4.4H-5.6Z', C.white) + flat('M1 -14.4H2.6L6 -.4H1.6Z', SHADE, 0.24) + line('M-2.2 -12.6L-2.8 -10.4', '#ffc2b2', 1.4) +
        shape('M-8.6 -1.4Q0 1.6 8.6 -1.4V2.4Q6 6 0 6Q-6 6 -8.6 2.4Z', C.red) + flat('M3 .4Q6.4 0 8 -.6V2.2Q6 5 2 5.4Z', SHADE, 0.24),
      46, 48, 1, 7,
    ) +
    flat('M36.6 51.4Q46 56.6 55.8 52.6Q53.4 55.4 46 55.4Q38.6 55 36.6 51.4Z', C.shallow) +
    gull(27, 11.6, 0.95) + gull(46, 9.6, 0.62)
  );
}

/** Coral de galhos redondos. */
const branches = (x: number, y: number, s: number, color: string): string => {
  const d = 'M0 0V-12M0 -3C-5 -4 -6 -7 -6 -11M0 -5C5 -6 6 -8 6 -13M-5.6 -7.6C-8 -8 -9 -9 -9 -11';
  return placed(line(d, INK, 5.6) + line(d, color, 3) + line('M-.7 -2V-11.6M5.3 -8.6V-12.6M-6.6 -8.4V-10.8', tone(color, 0.5), 0.9), x, y, s, 0);
};

const reef = (): string =>
  column(
    23, 50, tone(C.shallow, 0.22), C.shallow,
    flat('M3 41Q18 36.6 32 40Q48 44 61 40V50A29 9 0 0 1 3 50Z', tone(C.deep, 0.25), 0.35) +
      flat('M12 31L20 32L14 56L7 54ZM30 32H37L35 58H26ZM46 32L51 31L49 55L43 57Z', '#ffffff', 0.22) +
      // Areia do fundo.
      flat('M3 48Q12 45.4 24 48.6Q42 52.4 61 47.4V50A29 9 0 0 1 3 50Z', C.sand) + line('M3 48Q12 45.4 24 48.6Q42 52.4 61 47.4', tone(C.sand, -0.3), 1.2) +
      branches(14.4, 52, 0.95, C.red) + branches(50.6, 51.6, 0.86, C.pink) +
      // Coral cérebro.
      shape('M22.4 56.4C20.4 49 25 45.6 30 45.8C36 46 39.4 50.4 37.8 57Q30 58.6 22.4 56.4Z', C.yellow) + flat('M34 47.4C38 50 38.4 53.6 37.4 56.4Q34.6 57.2 32 57.2C35.4 54 35.6 50.6 34 47.4Z', SHADE, 0.2) + line('M25 53.6q1.4 -3 3 -.6t3 -.8M27.6 49.4q1.6 -2 3 -.2M29.4 55.4q1.6 -1.6 3.2 -.4', tone(C.yellow, -0.34), 1.1) +
      tube('M42.4 56V50.4M45.6 55V52', '#b78be0', 3, 2.2) + dot(42.4, 50, 0.9, '#5b3c80') + dot(45.6, 51.6, 0.9, '#5b3c80') +
      miniFish(34, 39.4, 0.82, '#ff9d3c', -4, 1.5) + line('M31.8 36.6Q30.8 39.4 31.8 42M35.8 36.2Q35 39.4 35.8 42.4', C.white, 1.5) +
      oval(24, 37.6, 1.3, 1.3, 'none', `stroke="${C.foam}" stroke-width="1"`) + oval(22.4, 34.6, 0.9, 0.9, 'none', `stroke="${C.foam}" stroke-width=".9"`),
  ) +
  line('M9 23q2.6 -2 5.2 0M46 27.4q2.8 -2.2 5.6 0M48 19.4q2.2 -1.8 4.4 0M17 28.4q2 -1.6 4 0', C.foam, 1.6) +
  // Barquinho por cima, com a sombra na água.
  dot(33, 25, 13, C.deep, 3, 0.35) +
  shape('M31.4 16.4V3.4Q43 8 43.6 15.4Z', C.white) + flat('M38.4 7.2Q42.6 10.4 43 15L37.6 15.6Q39.6 11.4 38.4 7.2Z', SHADE, 0.16) + shape('M28.6 15.6V6Q21.6 9.8 20.8 15Z', '#ff9d3c') + tube('M30 19V2.6', C.wood, 1.2, 2) +
  shape('M17.4 17.6Q31 20.4 47 16.8Q45 24.6 39.4 25.6H25Q19.6 24.8 17.4 17.6Z', C.red) + flat('M18.6 20.4Q31 23 45.8 19.8L45 21.8Q31 25 19.6 22.4Z', C.white) + flat('M46 17.6Q44 24.2 39 24.9H33Q40 23 41.4 18.4Z', SHADE, 0.24);

/** Luzinha viva no escuro. */
const glow = (x: number, y: number, r: number, color: string): string => dot(x, y, r * 2.6, color, r * 2.6, 0.25) + dot(x, y, r * 1.6, color, r * 1.6, 0.45) + dot(x, y, r * 0.8, '#fffbe0');

const deep = (): string => {
  const night = '#17395f';
  return (
    dot(33, 13.4, 15, '#ffcf5e', 13, 0.35) + dot(33, 12.6, 9.4, '#ffe39a', 9, 0.6) +
    column(
      29, 50, '#235f8a', '#2b7ba3',
      flat('M3 38Q18 42 32 38.6Q48 35 61 39V50A29 9 0 0 1 3 50Z', '#1c4a75') + flat('M3 45.4Q18 42 34 46Q50 49 61 45V50A29 9 0 0 1 3 50Z', night) +
        // Pé do rochedo sumindo no fundo.
        flat('M17 32L12 47L6 55.4Q18 59 32 59Q46 59 57 55.6L51 48L47.6 32Z', '#0f2747', 0.55) +
        // Tamboril espiando com a lanterna acesa.
        glow(16.6, 45.4, 1.7, '#ffe27a') + line('M28.6 43.8C26.4 39.4 19.8 39.8 17.6 43.4', '#c9d7e4', 1.1) +
        placed(shape('M-8 1C-8 -5 -1 -6.6 4 -3.4L9 -6Q8 0 9.4 4.6L4.4 3C0 7 -8 6.6 -8 1Z', '#7d6b9a') + shape('M-7.4 1.4Q-3 3.6 0 .6Q0 4.6 -4 4.8Q-7 4.6 -7.4 1.4Z', '#3b2440', 'stroke-width="1"') + ball(-2.6, -2, 1.5, '#fffdf4', 'stroke-width=".9"') + dot(-2.8, -2, 0.8, INK), 30.6, 48.6, 0.95, 0, 1.4) +
        glow(47, 44, 1.2, '#8ff0e0') + glow(52.4, 50, 0.9, '#8ff0e0') + glow(42.6, 54, 1, '#f7a6d0') + glow(11.4, 52, 0.9, '#8ff0e0') + glow(21, 55, 0.8, '#8ff0e0') + glow(54.6, 40.6, 0.7, '#ffe27a'),
    ) +
    line('M8 28q2.6 -2 5.2 0M50 33q2.6 -2 5.2 0M50 25.4q2 -1.6 4 0', '#9fd8e8', 1.5) +
    // Rochedo com espuma em volta.
    oval(32.6, 31, 18.4, 4.8, 'none', `stroke="${C.foam}" stroke-width="1.8"`) +
    shape('M15.6 31.4C16 27 19 26 20 22.6C21 19.6 25 20.6 27 18.4C30 16 36 16.4 38.4 19C41 20 42.4 23 44.6 24.8C47.6 27 49.6 29 49.4 31.6Q41 35.8 32.6 35.6Q22 35.6 15.6 31.4Z', C.stoneDark) +
    flat('M38.6 19.8C41 21 42 23.6 44.2 25.4C47 27.6 48.8 29.4 48.6 31.2Q42.4 34.4 35 34.8C38 30 39.6 25 38.6 19.8Z', SHADE, 0.32) + flat('M21 23.4C22 21.4 25 21.4 27.4 19.6C28.6 19 30 18.6 31.4 18.6C29 21.6 25 23 23.4 27C22.4 28.6 19 29 18.4 28C19 26.6 20.4 25.4 21 23.4Z', tone(C.stone, 0.4)) + line('M31 24L28.6 28L30.6 31M39 26.4L37 29.4', tone(C.stoneDark, -0.4), 1.1) +
    // Lanterna.
    tube('M33 18.4V15', C.iron, 2.2, 2.2) + shape('M28.4 7.4H37.6L36.6 15.4H29.4Z', '#ffd35e') + flat('M30.4 8.4H33.4L32.6 14.4H30.8Z', '#fffbe0') + line('M33.6 7.4V15.4', INK, 1.1) + shape('M27 7.6Q32.4 6 33 2.8Q33.6 6 39 7.6Z', C.iron) + shape('M28.4 15.2H37.6V17.4H28.4Z', C.iron, 'stroke-width="1.3"')
  );
};

const open = (): string => {
  const water = tone(C.blue, -0.08);
  return (
    ball(51, 11, 7.6, '#ffd663', 'stroke-width="1.5"') + dot(49.2, 9, 3.6, '#fff0b0') + cloud(54.6, 15.8, 0.72) +
    ground(water, 47, 31, 12.4) +
    // Cauda da baleia mergulhando.
    oval(47.4, 45.6, 10.4, 3.4, 'none', `stroke="${C.foam}" stroke-width="1.7"`) +
    shape('M43.8 45.8C45.6 41 45.8 37 44.6 33.6C41 33.4 36.8 31 35.6 25.6C40 25 44.6 26.4 47.4 30C50 26.2 54.8 24.6 59.6 25C58.6 30.6 54.6 33.4 50.4 33.8C49.6 37 50 41 51.6 45.8Q47.4 48 43.8 45.8Z', '#4a6483') +
    flat('M59 25.6C57.8 30.4 54 33 49.8 33.2C49 37 49.4 41.4 50.8 45.4Q49.4 46.2 47.4 46.2C48.6 40 47.4 35 48 31.6C51 28 55 26 59 25.6Z', SHADE, 0.24) + line('M38 27.4C41 27.4 43.6 28.6 45.4 30.6', '#9db6cf', 1.6) +
    flat('M42.6 45.4Q47.4 48.6 52.6 45.2Q50.6 49 47.4 49Q44 49 42.6 45.4Z', water) +
    dot(38.6, 38, 1, C.foam) + dot(55.4, 39, 1.1, C.foam) + dot(57, 35.4, 0.8, C.foam) +
    // Onda grande, enrolando para a direita.
    shape('M2 48C2 28 9 9.6 24 7.4C33 6 39.4 11.4 38.6 18.6C35.6 15.4 30.4 15.6 28 20C24.6 27 28.6 38 41 47.4C43 49 42.4 51.6 40 53C30 58 8 57.6 2 48Z', C.teal) +
    flat('M28 20C24.6 27 28.6 38 41 47.4C42.6 49 42 51 39.4 52.6C34 55 28 56 22 55.8C16 44 17 26 28 20Z', C.deep, 0.75) +
    flat('M5 45C6 29 12 16 23 12C15 20 11.4 32 12.4 48.4C9 48 6.4 47 5 45Z', tone(C.shallow, 0.1), 0.75) +
    line('M22 21.6C17 29 17 41 21 51M28 29.6C28 37 32 44.4 36.4 49', C.shallow, 1.4) +
    // Crista de espuma em gomos.
    shape('M10.6 18.4C9.4 14.4 12.4 11.6 15.4 11.6C16 6.4 21.4 3.6 25.6 5.4C29.4 2.4 36 4 37.4 8.4C42 9 43.6 14.4 41 17.4C42.4 20 40.4 23.6 37.2 22.6C35.6 24.6 32.4 23.4 32.8 20.4C32.8 17.4 30 16 27.6 17.4C25.6 13.8 21.6 13.4 19.4 16C16.4 14.6 12.6 15.6 10.6 18.4Z', C.foam) + line('M20 9.6q2.4 -2.2 5 -.8M31.6 8.4q2.4 0 3 2M36.6 14q1.8 1.2 1 3', '#a9d8dc', 1.3) +
    shape('M4 51.6C6 48.4 10 48.6 11.6 50.6C14 48.4 18 49.4 19 52C22 50 26 51 26.6 53.4C30 51.6 33.6 52 34.6 53.6C37 51 41.4 50.4 43.4 52.4C36 58.4 13 59.6 4 51.6Z', C.foam, 'stroke-width="1.3"')
  );
};

const island = (): string =>
  // Sol dourado atrás da ilhota.
  dot(33, 25, 23.6, '#ffd45e', 23.6, 0.5) + ball(33, 26, 16.4, '#ffd663', 'stroke="#d99a2b" stroke-width="1.4"') + dot(31, 24, 11.6, '#ffeeb0', 11.6, 0.8) +
  ground(C.shallow, 47, 31, 12.4) + dot(32, 48.6, 24, '#c8f4e4', 8, 0.65) +
  line('M4.6 45q2.4 -2 4.8 0M53.6 50.6q2.4 -2 4.8 0M43 56q2.4 -2 4.8 0', C.foam, 1.6) + dot(12, 53, 5, '#ffe58f', 1.1, 0.9) + dot(50, 42, 4, '#ffe58f', 0.9, 0.9) +
  // Areia em dois degraus, com espuma na beira.
  oval(32, 47, 21.6, 7.4, tone(C.sand, -0.22), `stroke="${C.foam}" stroke-width="2.4"`) + oval(32, 44.8, 20, 6.8, C.sand, 'stroke-width="1.4"') + dot(27.6, 43.4, 13, tone(C.sand, 0.45), 3.8) +
  contactShadow(37, 44, 10, 2.6) +
  palm(37, 44, 47.4, 21.6, 0.72) + palm(29, 44.6, 20.6, 14.6, 0.9) +
  bush(33, 42, 7, 4.6, 8, C.leaf) + blooms([[29.4, 43.6, 3.6, C.pink], [36.4, 43.2, 3.8, C.red]], 1.1) +
  // Concha na areia.
  shape('M17.6 49.4C16.4 46.4 18.6 44.4 21 44.4C23.4 44.4 25.6 46.4 24.4 49.4Q21 51 17.6 49.4Z', tone(C.pink, 0.45), 'stroke-width="1.2"') + line('M21 46V49M19 46.8L19.8 49M23 46.8L22.2 49', tone(C.pink, -0.15), 0.9) +
  sparkle(55, 31, 5, '#ffe58f') + sparkle(8, 34, 4, '#ffe58f') + sparkle(35, 6, 3.4, '#ffe58f');

const DRAWINGS: Record<RegionId, string> = {
  'costa-rasa': shore(),
  recife: reef(),
  'aguas-profundas': deep(),
  'mar-aberto': open(),
  'ilha-tropical': island(),
};

/** Cartão-postal de cada mar. */
export const seaIcon = (id: RegionId): string => thumb(DRAWINGS[id]);
