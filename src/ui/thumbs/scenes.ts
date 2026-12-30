import { C, INK, SHADE, coin, contactShadow, dot, flat, ground, line, miniFish, oval, sea, shape, sparkle, thumb, tone, tube, xy } from './draw';
import { bobber } from './gear';
import { box, castShadow, view } from './house';

function cast(): string {
  return (
    sea(46) +
    flat('M12 53C18 47.5 28 48 33 52C37 48.5 40 49 42 48.5C40.5 52 41 55 42.5 57.5C39 57 36 56 33 54.5C28 57.5 17 57 12 53Z', C.deep, 0.55) +
    oval(41, 43, 13, 4.2, 'none', `stroke="${C.foam}" stroke-width="1.8"`) + oval(41, 43, 8, 2.5, 'none', `stroke="${C.foam}" stroke-width="1.6"`) +
    line('M52 6Q42 14 41 31', '#8a7a6c', 1.1) +
    tube('M4 30Q24 9 52 6', C.woodLight, 2.4) + tube('M3 31L13 22', C.woodDark, 4.4) +
    bobber(41, 38, 1.35) +
    flat('M32 43.5Q41 48.5 50 43.5Q48 47 41 47.2Q34 47 32 43.5Z', C.shallow)
  );
}

function stockpile(): string {
  const v = view(7, 42);
  const slats = (x: number, y: number, z: number, w: number, h: number): string =>
    line(`M${xy(v(x, y + h / 2, z))}L${xy(v(x + w, y + h / 2, z))}M${xy(v(x + w / 2, y, z))}L${xy(v(x + w / 2, y + h, z))}`, tone(C.woodLight, -0.3), 1.1);
  return (
    ground(C.path, 48) + castShadow(v, 36, 18, 6) +
    box(v, [0, 0, 6], [17, 15, 12], C.woodLight) + slats(0, 0, 6, 17, 15) +
    box(v, [2, 15, 7], [14, 11, 10], C.wood) + slats(2, 15, 7, 14, 11) +
    // Barril.
    shape('M41 20Q37 32 41 45Q49 49 57 45Q61 32 57 20Z', C.wood) + flat('M51 21Q54 33 51 46.5Q55 46.5 56.5 44.5Q60 32 56.5 21Z', SHADE, 0.28) +
    oval(49, 20, 8, 3, C.woodLight) + line('M39.3 28Q49 32 58.7 28M39.6 39Q49 43 58.4 39', C.iron, 2) +
    // Caixote aberto com peixe no gelo.
    box(v, [9, 0, -9], [22, 10, 10], C.woodLight) + slats(9, 0, -9, 22, 10) +
    shape(`M${xy(v(11, 10, -7))}Q${xy(v(14, 16, -4))} ${xy(v(20, 13, -4))}Q${xy(v(28, 16, -4))} ${xy(v(30, 10, -7))}L${xy(v(30, 10, -1))}L${xy(v(11, 10, -1))}Z`, '#e6f7fb', 'stroke-width="1.2"') +
    miniFish(...v(15.5, 15, -3), 0.75, C.fish, -14, 1.3) + miniFish(...v(25, 15, -3), 0.75, C.pink, 24, 1.3)
  );
}

/** Baú de moedas da renda passiva. */
function chest(full: boolean): string {
  const v = view(8, 40);
  const heap = full
    ? [[17, 25], [26, 23], [36, 26], [45, 29], [21, 20.5], [31, 19], [40, 23], [27, 15.5], [35, 17]]
    : [[17, 28], [26, 27], [36, 30], [45, 32], [23, 24.5], [32, 25.5], [40, 28.5]];
  return (
    contactShadow(38, 48.5, 24, 6) +
    // Tampa aberta para trás.
    shape('M14 26L13 12Q15 4 24 6L49 13Q57 16 56 24L55 36Z', tone(C.wood, -0.25)) +
    flat('M17 25L16 13.5Q18 8 24 9.5L47 16Q53 18 52.5 24L52 33Z', tone(C.woodDark, -0.25)) +
    heap.map(([x, y]) => coin(x!, y!, 6)).join('') +
    box(v, [0, 0, 0], [36, 14, 15], C.wood).replace(/<path[^>]*>$/, '') +
    line(`M${xy(v(0, 7))}L${xy(v(36, 7))}`, tone(C.wood, -0.35), 1.2) +
    [4, 28].map((x) => shape(`M${xy(v(x, 14))}L${xy(v(x + 4, 14))}L${xy(v(x + 4, 0))}L${xy(v(x, 0))}Z`, C.yellow, 'stroke-width="1.4"')).join('') +
    shape(`M${xy(v(15, 14.5))}L${xy(v(22, 14.5))}L${xy(v(22, 6))}L${xy(v(15, 6))}Z`, C.yellow, 'stroke-width="1.5"') + dot(...v(18.5, 10.5), 1.4, INK) +
    (full ? coin(12, 55, 6) + coin(22, 58.5, 5.5) + sparkle(54, 8, 6) + sparkle(9, 13, 4) : '')
  );
}

const hourglass = (): string =>
  contactShadow(37, 57, 23, 4) +
  shape('M19 11C19 24 28 26 28 32C28 38 19 40 19 53H45C45 40 36 38 36 32C36 26 45 24 45 11Z', '#d9f1f5') +
  flat('M22.5 21C25 26 29.5 27 30.5 32H33.5C34.5 27 39 26 41.5 21Q32 23.5 22.5 21Z', C.yellow) +
  line('M32 32V44', C.yellow, 1.8) +
  flat('M20.5 52C21 46 26 45 32 42C38 45 43 46 43.5 52Z', C.yellow) +
  flat('M21 14C22 21 25 23.5 28 27C25.5 25.5 21 23 21 14ZM21 50C21 43 25 40.5 28 37C27 41 23.5 43 21 50Z', '#ffffff', 0.9) +
  tube('M16 13V51M48 13V51', C.woodLight, 2) +
  shape('M12 5H52V11H12ZM12 53H52V59H12Z', C.wood) + flat('M13 6H51V7.5H13ZM13 54H51V55.5H13Z', tone(C.wood, 0.4)) + flat('M40 5.8H51.2V10.2H40ZM40 53.8H51.2V58.2H40Z', SHADE, 0.22);

const basket = (): string =>
  contactShadow(33, 55, 24, 5) +
  tube('M12 31C12 1 52 1 52 31', C.wood, 3) +
  oval(32, 31, 24, 8, C.woodLight) + oval(32, 31.5, 18.5, 5.2, tone(C.woodDark, -0.3), 'stroke-width="1.4"') +
  shape('M8 31Q9 50 14 54Q32 61 50 54Q55 50 56 31Q52 39 32 39Q12 39 8 31Z', C.woodLight) +
  flat('M44 38.2Q54 36 55.2 33Q54 50 49.5 53.5Q45 55.5 41 56Q45 48 44 38.2Z', SHADE, 0.24) +
  line('M9.5 41Q32 51 54.5 41M11.5 48.5Q32 57.5 52.5 48.5', tone(C.woodLight, -0.38), 1.4) +
  line('M17 38.5L20 55.5M27 40.5L28.5 57M37 40.5L35.5 57M47 38.5L44 55.5', tone(C.woodLight, -0.38), 1.4);

/** Quadro de avisos da vila, com um papel e uma estrela. */
const quest = (): string =>
  contactShadow(34, 58, 23, 4) +
  tube('M14 16V57M50 16V57', C.wood, 4) +
  shape('M6 15Q5 11 9 10.5L55 8Q59 8 59 12L58 44Q58 48 54 48L10 49.5Q6 49.5 6 45.5Z', C.woodLight) +
  flat('M7.5 40L57 38L56.5 44Q56.5 46.5 54 46.5L10 48Q7.5 48 7.5 45.5Z', SHADE, 0.18) +
  line('M8 22.5L57 20.5M8 35.5L57 34', tone(C.woodLight, -0.3), 1.2) +
  shape('M17 15L46 13L48 43L41 44Q30 46 19 45Z', '#fffaf0') +
  flat('M41 44L48 43L42.5 37.5Z', '#e3cfa2') +
  shape('M32 17.5L35.6 25L43.8 25.8L37.8 31.4L39.6 39.4L32.4 35.5L25.4 40L26.8 31.9L20.5 26.6L28.7 25.2Z', C.yellow) +
  flat('M31.8 20.5L34.2 26.3L40 27Q33 28 28.5 31L28.6 30.8L24 27.2L29.8 26.3Z', '#ffe9a0', 0.9) +
  dot(31.5, 14.8, 2.6, INK) + dot(31.2, 14.4, 1.7, C.red);

/** Cenas avulsas dos painéis. */
export const SCENES = {
  cast: thumb(cast()),
  stock: thumb(stockpile()),
  safe: thumb(chest(false)),
  safeFull: thumb(chest(true)),
  hourglass: thumb(hourglass()),
  basket: thumb(basket()),
  quest: thumb(quest()),
};
