import type { AreaId } from '../../config/areas';
import { C, INK, SHADE, ball, contactShadow, dot, flat, ground, line, oval, placed, shape, sparkle, thumb, tone, tube, xy } from './draw';
import { blooms, bush, palm, tuft } from './decorationsExtra';
import { box, view } from './house';

/** Barquinho velho, adernado na areia, com o costado furado. */
const wreck = (x: number, y: number): string =>
  dot(x + 3, y + 7, 16, SHADE, 3.6, 0.22) +
  placed(
    shape('M-16 -7Q-2 -12 17 -9Q4 1 -16 -7Z', tone(C.woodDark, -0.25)) + line('M-6 -9.4L-4.6 -4.6M4 -10L6 -4.6', C.wood, 2) +
      shape('M-16 -7Q2 0 17 -9Q16 3 9 8H-8Q-15 3 -16 -7Z', tone(C.blue, 0.22)) + flat('M-15.4 -3.4Q2 3.4 16.2 -4.8L14.8 -.6Q2 6.6 -14 .4Z', C.cream) +
      flat('M16.2 -7.4Q15 2.6 8.6 7.4H1Q9 3 10.6 -5.6Z', SHADE, 0.22) +
      shape('M-6.6 .2L-2.4 -.6L.6 1.4L-1 5L-5.4 5.4L-8 3Z', tone(C.woodDark, -0.45), 'stroke-width="1.2"') + line('M-4.4 .4L-4.8 5', C.woodLight, 1.4) +
      line('M-16 -7Q2 0 17 -9', INK, 4) + line('M-16 -7Q2 0 17 -9', C.woodLight, 1.6),
    x, y, 1, 9, 1.6,
  );

const enseada = (): string =>
  ground(C.shallow, 44, 31, 15) +
  // A areia faz a curva por trás e a água clara fica na frente.
  shape('M1 44A31 15 0 0 1 58.5 36.4C52 36 48 38 47 42C46 47.5 40 49 33 49.5C26 50 23 53 21.5 58.1V61.2A31 15 0 0 1 1 47Z', tone(C.sand, -0.24), 'stroke="none"') +
  shape('M1 44A31 15 0 0 1 58.5 36.4C52 36 48 38 47 42C46 47.5 40 49 33 49.5C26 50 23 53 21.5 58.1A31 15 0 0 1 1 44Z', C.sand, 'stroke="none"') +
  dot(20, 39, 14, tone(C.sand, 0.35), 6) +
  line('M56.5 36.6C51 36.4 48 38 47 42C46 47.5 40 49 33 49.5C26 50 23 53 22 57.2', C.foam, 2.4) +
  line('M52 44q3 -2.4 6 0M40 54q3.5 -2.6 7 0M50 50.4q2.6 -2 5 0M30 56.6q2.6 -2 5 0', C.foam, 1.6) +
  contactShadow(15, 42, 8, 2.4) +
  palm(25, 36, 39.5, 12, 0.74) + palm(13, 43, 15.6, 14.5, 0.76) +
  wreck(35, 45) +
  placed(shape('M0 -5L1.5 -1.7L5 -1.4L2.4 1L3.2 4.4L0 2.6L-3.2 4.4L-2.4 1L-5 -1.4L-1.5 -1.7Z', C.red, 'stroke-width="1.3"'), 13, 51, 0.75, 12, 1.3) +
  sparkle(57, 30, 4);

const bosque = (): string =>
  ground(C.grass, 48, 31, 12) + dot(36, 48, 24, SHADE, 8, 0.16) +
  // Tronco largo, de raízes abertas.
  shape('M12 51Q20 48 22.5 39L22 27H40L39.5 38Q42 47 51 49.5Q44 51.5 38 49.5L36.5 53L31 50L25 54L22.5 50.5Q17 53 12 51Z', C.wood) +
  flat('M39 28L38.4 38.4Q40 46 48 49.4Q43 50.4 38 48.4L36 51.4L33.6 49.6Q34.5 38 32.6 28Z', SHADE, 0.27) + line('M26.5 34Q27.5 42 25 47M30.4 36V44', tone(C.wood, -0.42), 1.2) +
  oval(28.6, 40.4, 2.4, 3.2, tone(C.woodDark, -0.4), 'stroke-width="1.2"') +
  bush(48.6, 25, 11.8, 10, 9, tone(C.leaf, -0.08)) + bush(15.4, 24.5, 11.8, 10.4, 9, C.leaf) + bush(32, 29.6, 13, 6.4, 9, tone(C.leaf, -0.06)) + bush(32, 15.6, 18.4, 11.8, 12, C.leaf) +
  line('M37 14q2 -2 4 0M44 20q2 -2 4 0M28 20q2 -2 4 0M12 26q2 -2 4 0M36 8q2 -2 4 0', tone(C.leaf, -0.34), 1.2) +
  // Laguinho na sombra.
  shape('M23 54.4C23 50.4 31 49 41 49.4C51 49.6 57 51.6 55.4 55C53 59 44 60.4 36.6 60.2C28.6 60 23 58.4 23 54.4Z', tone(C.stone, 0.25)) +
  shape('M26.6 54.4C26.6 52 33 51.4 41 51.6C48.6 51.8 53 52.8 52 54.8C50 57.6 43 58.2 37 58C31 57.8 26.6 56.8 26.6 54.4Z', C.shallow, 'stroke-width="1.2"') + line('M31 54.6q2.6 -1.8 5.2 0M39 56.6q2 -1.4 4 0', C.foam, 1.5) + oval(46, 54.4, 2.8, 1.3, C.leafLight, 'stroke-width="1"') +
  blooms([[9, 47, 3.8, C.pink], [17, 56, 4.2, C.yellow], [56.6, 47, 3.8, C.white]], 1.2) + tuft(8.5, 54);

const mirante = (): string => {
  const v = view(23.5, 37, 0.9);
  const brass = '#e2a83c';
  const spyglass = (from: number, to: number, r: number, color: string): string =>
    shape(`M${from} ${-r}H${to}V${r}H${from}Z`, color, 'stroke-width="1.5"') + flat(`M${from + 0.8} ${r * 0.3}H${to - 0.8}V${r - 0.7}H${from + 0.8}Z`, SHADE, 0.25) + flat(`M${from + 0.8} ${0.8 - r}H${to - 0.8}V${1.6 - r}H${from + 0.8}Z`, '#fff0b8');
  return (
    ground(C.shallow, 42, 31, 13) + flat('M4 37A31 13 0 0 1 60 37Q32 33 4 37Z', C.deep, 0.35) +
    line('M5 42q3 -2.4 6 0M14 37q2.6 -2 5 0', C.foam, 1.6) +
    // Veleiro ao longe.
    shape('M4.5 31.5H15.5L13.5 35H6.5Z', C.wood, 'stroke-width="1.3"') + shape('M10.6 30.5V17Q17 23 17 29.4Z', C.white, 'stroke-width="1.3"') + shape('M8.8 30V21.5Q5 26 4.6 30Z', C.red, 'stroke-width="1.2"') +
    // Morro com a trilha até o estrado.
    shape('M4 50C7 45 14 44.6 18 41C21 38 24 36.4 32 36C46 35.4 55 37 58 42.4C60 45.6 61.5 47 61.5 50C58 57.6 46 61.8 33 61.8C18 61.8 7 57 4 50Z', C.grass) +
    flat('M58.4 43.6C60 46.4 60.8 47.8 60.7 49.8C57.4 56.6 46 61 33 61C26 61 20 60 15 58C34 58.4 50 54 58.4 43.6Z', SHADE, 0.2) +
    flat('M7 49.6C10 46.6 16 45.6 20 42.4C23 40 26 38.6 30 38.4C27 42 25 47 18 50.4C14 52 9 52 7 49.6Z', tone(C.grass, 0.32)) +
    line('M27 61C25 57 36 56 36 52.4C36 50 38 49 41 48', tone(C.path, -0.36), 5.6) + line('M27 60.4C25 57 36 56 36 52.4C36 50 38 49 41 48', C.path, 3.2) +
    // Guarda-corpo de corda atrás do estrado.
    tube([1, 14.5, 28].map((x) => `M${xy(v(x, 2, 13))}L${xy(v(x, 13, 13))}`).join(''), C.wood, 1.8, 2.2) +
    line(`M${xy(v(1, 11.5, 13))}Q${xy(v(8, 7, 13))} ${xy(v(14.5, 11.5, 13))}Q${xy(v(21, 7, 13))} ${xy(v(28, 11.5, 13))}`, INK, 2.6) + line(`M${xy(v(1, 11.5, 13))}Q${xy(v(8, 7, 13))} ${xy(v(14.5, 11.5, 13))}Q${xy(v(21, 7, 13))} ${xy(v(28, 11.5, 13))}`, C.rope, 1.1) +
    box(v, [0, 0, 0], [29, 3.4, 14], C.woodLight) + line([7, 14.5, 22].map((x) => `M${xy(v(x, 3.4))}L${xy(v(x, 3.4, 14))}`).join(''), tone(C.woodLight, -0.34), 1) +
    // Tripé e luneta de latão, virada para o mar.
    tube('M41 20L41.6 35M41 20L34 38.6M41 20L48.6 40', C.wood, 1.7, 2.3) + ball(41, 20.4, 2.6, C.woodDark, 'stroke-width="1.3"') +
    placed(
      spyglass(8, 15, 1.9, tone(brass, -0.14)) + shape('M15 -2.8H17.6V2.8H15Z', C.woodDark, 'stroke-width="1.3"') + spyglass(-3, 9, 2.8, brass) + spyglass(-18, -2, 3.8, tone(brass, 0.12)) + shape('M-20.6 -5H-17.6V5H-20.6Z', tone(brass, 0.35), 'stroke-width="1.5"') +
        oval(-20.8, 0, 1.6, 4.4, C.glass, 'stroke-width="1.3"'),
      41, 17, 1, 24, 1.6,
    ) +
    tuft(12, 54) + tuft(54, 50) + blooms([[17, 55, 3.8, C.white], [49, 56, 3.8, C.yellow]], 1.1)
  );
};

const DRAWINGS: Record<AreaId, string> = { enseada: enseada(), bosque: bosque(), mirante: mirante() };

/** A área depois de aberta. */
export const areaIcon = (id: AreaId): string => thumb(DRAWINGS[id]);

/** Pinheiro em três saias, com o lado direito na sombra. */
const pine = (x: number, y: number, s: number): string => {
  const skirt = (top: number, low: number, rx: number): string =>
    shape(`M0 ${top}L${rx} ${low - 1}Q${rx * 0.75} ${low + 1.6} ${rx * 0.45} ${low}Q0 ${low + 3.4} ${-rx * 0.45} ${low}Q${-rx * 0.75} ${low + 1.6} ${-rx} ${low - 1}Z`, C.pine) +
    flat(`M0 ${top + 1.4}L${rx - 1.6} ${low - 1}Q${rx * 0.7} ${low + 0.6} ${rx * 0.4} ${low - 0.6}Z`, SHADE, 0.24) + line(`M-1.6 ${top + 5}L${-rx * 0.62} ${low - 3}`, tone(C.pine, 0.4), 1.8);
  return placed(shape('M-2.4 18V30H2.4V18Z', C.wood) + skirt(3, 21, 11) + skirt(-6, 12, 9.4) + skirt(-14, 3, 7.4), x, y, s, 0, 1.6);
};

function wild(): string {
  return (
    ground(C.grass, 49, 31, 11.5) + dot(33, 50, 27, SHADE, 8.5, 0.18) +
    palm(18, 44, 13.4, 13, 0.7) + pine(50, 17, 1.05) +
    // Árvore do meio, com o tronco à mostra.
    tube('M33 42V24', C.wood, 3.6) + bush(33, 14.6, 12.4, 11.4, 10, C.leaf) +
    bush(20, 34, 10, 8.4, 8, C.leaf) + bush(45, 35, 9.4, 8, 8, C.leafLight) + bush(33, 40, 8, 6, 8, C.pine) +
    bush(11.4, 46, 9, 8.4, 8, C.leafLight) + bush(52.4, 47.6, 9, 8.4, 8, C.leaf) +
    blooms([[9, 43, 3.8, C.pink], [54.6, 45, 3.8, C.white], [21, 32, 3.4, C.yellow]], 1.1) +
    // Placa na entrada, com a seta para dentro.
    tube('M31.5 60V46', C.wood, 3.2) +
    shape('M18.5 42.4L41 40.6L47 46L41.4 52.6L18.8 53.6Z', C.woodLight) + flat('M19.6 50.6L42.6 49.4L41 51.8L19.6 52.8Z', SHADE, 0.22) + line('M23.5 47.9L35 47.3', tone(C.woodLight, -0.35), 1.1) +
    dot(21.6, 45, 0.9, INK) + dot(21.8, 51, 0.9, INK) +
    tuft(24.5, 59.8) + tuft(39.4, 59.6)
  );
}

/** Mato fechado: a área ainda por abrir. */
export const WILD_ICON = thumb(wild());
