import type { REEL_NAMES, ROD_NAMES } from '../../data/baits';
import { C, INK, ball, contactShadow, dot, flat, group, line, miniFish, oval, shape, sparkle, thumb, tone, tube } from './draw';

export type RodName = (typeof ROD_NAMES)[number];
export type ReelName = (typeof REEL_NAMES)[number];

const GOLD = '#f2b632';
const CORK = '#e3b77c';

const bobber = (x: number, y: number, s = 1): string =>
  tube(`M${x} ${y - 7.5 * s}V${y - 4 * s}`, C.iron, 1, 1.6) +
  ball(x, y, 5.4 * s, C.white) +
  flat(`M${x - 4.7 * s} ${y + 0.4}a${4.7 * s} ${4.7 * s} 0 0 1 ${9.4 * s} 0Z`, C.red) +
  dot(x - 1.8 * s, y - 2 * s, 1.2 * s, '#ffd9cf');

// ---------- varas: todas na mesma pose, para comparar de uma olhada ----------

/** Afina do cabo até a ponta. */
const blankPath = (w: number): string => {
  const [a, b, c] = [w * 0.36, w * 0.3, w * 0.24].map((v) => Number(v.toFixed(1))) as [number, number, number];
  return `M${9 - a} ${57 - a}L${26 - b} ${38 - b}Q${42 - c} ${20 - c} 57 8.4L57.8 9.4Q${42 + c} ${20 + c} ${26 + b} ${38 + b}L${9 + a} ${57 + a}Z`;
};
const GRIP = 'M8 58L22 42.5';
/** Pontos da vara onde vão nós, passadores e anéis. */
const STOPS = [[27, 37], [34.5, 29], [42.5, 20.8], [50, 14.3]] as const;

interface Rod {
  blank: string;
  width: number;
  /** Brilho ao longo da vara. */
  shine: string;
  /** Nós do bambu ou amarrações dos passadores. */
  rings: string;
  guides?: string;
  grip?: string;
  reel?: { color: string; spool: string; size: number };
  extra?: string;
}

function rod({ blank, width, shine, rings, guides, grip, reel, extra = '' }: Rod): string {
  const wraps = STOPS.map(([x, y]) => `M${x - 1.6} ${y - 1.8}l3.2 3.6`).join('');
  return (
    line('M57 9V40', '#8a7a6c', 1.1) +
    (guides ? STOPS.slice(1).map(([x, y]) => ball(x + 2.6, y + 3, 1.9, 'none', `stroke="${INK}" stroke-width="2.6"`) + ball(x + 2.6, y + 3, 1.9, 'none', `stroke="${guides}" stroke-width="1.2"`)).join('') : '') +
    shape(blankPath(width), blank) +
    line('M9.5 55.5L26 37Q41.5 19.5 54 10.3', shine, width * 0.26, 0.8) +
    line(wraps, INK, 3.4) +
    line(wraps, rings, 1.9) +
    (grip ? tube(GRIP, grip, 5.6) + line('M10.3 53.6L19.5 43.4', tone(grip, 0.5), 1.4) + line('M7 57L10.5 60M20 41.5L24 45', INK, 1.4) : '') +
    (reel
      ? tube('M24 42L30 47', C.iron, 2, 2.4) +
        ball(32, 49, reel.size, reel.color) +
        ball(32, 49, reel.size * 0.56, reel.spool, 'stroke-width="1.2"') +
        flat(`M${32 - reel.size * 0.75} 48.2a${reel.size * 0.8} ${reel.size * 0.8} 0 0 1 ${reel.size * 0.75} -${reel.size * 0.72}`, tone(reel.color, 0.6), 0.8) +
        tube(`M32 49L${33 + reel.size} ${50 + reel.size * 0.7}`, C.iron, 1.4, 2.2) +
        ball(33.5 + reel.size, 50.5 + reel.size * 0.7, 2.2, C.woodDark, 'stroke-width="1.3"')
      : '') +
    extra
  );
}

const RODS: Record<RodName, string> = {
  'Vara de bambu':
    rod({ blank: '#c9c75a', width: 4.6, shine: '#f3f0a8', rings: '#8f8f35' }) +
    // Folhinha que sobrou no bambu e a linha amarrada na ponta.
    shape('M34.5 29C28 27 24.5 22.5 24.5 17.5C31 18.5 35 23 34.5 29Z', C.leafLight, 'stroke-width="1.4"') +
    line('M27 20.5L33 27', tone(C.leaf, -0.2), 1) +
    line('M52.5 10.5l3 3.5M55 8.5l3 3.5', INK, 2.8) + line('M52.5 10.5l3 3.5M55 8.5l3 3.5', C.cream, 1.4) +
    bobber(57, 47),
  'Vara de fibra': rod({ blank: C.blue, width: 4.8, shine: '#b9d8f4', rings: C.cream, guides: '#d9dde0', grip: CORK, reel: { color: '#c9ced2', spool: C.cream, size: 6.2 } }) + bobber(57, 47),
  'Vara de carbono': rod({ blank: '#3b4148', width: 5.4, shine: '#9fb0ba', rings: C.shallow, guides: C.shallow, grip: '#5a626b', reel: { color: C.teal, spool: C.shallow, size: 7.4 } }) + bobber(57, 47),
  'Vara do mestre':
    rod({ blank: '#a8322f', width: 6, shine: '#ff9d7d', rings: GOLD, guides: GOLD, grip: C.woodDark, reel: { color: GOLD, spool: C.red, size: 8.4 }, extra: line('M12 51L15.5 54.5M16 46.5L19.5 50', GOLD, 1.8) }) +
    miniFish(55.5, 47, 0.8, GOLD, 90, 1.4) +
    sparkle(16, 17, 7) + sparkle(29, 8, 3.8),
};

// ---------- molinetes ----------

interface Reel {
  body: string;
  spool: string;
  thread: string;
  knob: string;
  scale: number;
  /** Manivela com um ou dois pegadores. */
  double?: boolean;
  trim?: string;
}

function reel({ body, spool, thread, knob, scale, double, trim }: Reel): string {
  const lit = tone(body, 0.5);
  const dark = tone(body, -0.3);
  const crank = double ? 'M34 51L54 33' : 'M43 41L54 51';
  const drawing =
    // Pé que prende na vara.
    shape('M22 6.5Q38 3.5 54 6.5L52.5 11Q38 9 23.5 11Z', C.iron) +
    shape('M35 10H42L45 27H37Z', dark) + flat('M36.5 10.8H38.5L40.5 26H38.3Z', lit, 0.7) +
    // Corpo.
    shape('M30 27C36 23 50 23 53 31C56 41 50 50 41 50C35 50 31 48 30 46Z', body) +
    flat('M33 28.5C39 25.5 47 26 50 31C43 29 38 30.5 33 34Z', lit, 0.85) +
    flat('M31 45.5C38 48.5 48 47 52.5 36C54 44 48 49 41 49C36 49 33 48 31 46.5Z', dark, 0.7) +
    // Rotor, carretel e linha.
    shape('M25 24.5H31.5V48.5H25Q22 36.5 25 24.5Z', dark) +
    shape('M11 28H25V45H11Z', thread) +
    line('M14 28.5V44.5M17.5 28.5V44.5M21 28.5V44.5', tone(thread, -0.32), 1.1) +
    shape('M22.5 25.5h3.5v22h-3.5Z', spool) +
    shape('M7 26Q9 24.5 11 25V48Q9 48.5 7 47Q5.5 36.5 7 26Z', spool) + flat('M7.7 27Q8.5 26.2 9.5 26.3V35H7.3Q7.2 31 7.7 27Z', tone(spool, 0.6), 0.9) +
    // Alça da linha.
    tube('M29 26C24 14 8 14 5 22C3.5 27 4 33 6 37', trim ?? '#dfe4e7', 1.7, 2.4) +
    tube(crank, trim ?? '#dfe4e7', 2.6, 2.8) +
    ball(43, 41, 3.6, trim ?? C.iron, 'stroke-width="1.4"') +
    (double ? group(shape('M-3.5 -4h7v8h-7Z', knob), 'transform="translate(33 52.5) rotate(48)"') : '') +
    group(shape('M-3.8 -4.5h7.6v9h-7.6Z', knob) + flat('M-2.6 -3.3h2v6.6h-2Z', tone(knob, 0.5)), `transform="translate(${double ? '55 32' : '55 53'}) rotate(${double ? 48 : -48})"`);
  return contactShadow(32, 59, 18, 2.6) + group(drawing, `transform="translate(${32 - 32 * scale} ${58 - 58 * scale}) scale(${scale})" stroke-width="${(1.6 / scale).toFixed(2)}"`);
}

const REELS: Record<ReelName, string> = {
  // Só a linha enrolada em um carretel de madeira.
  'Carretel simples':
    contactShadow(31, 55, 21, 4) +
    shape('M14 47V51C14 57.5 46 57.5 46 51V47Z', C.wood) + oval(30, 47, 16, 5.4, C.woodLight) +
    shape('M19 20V46C19 50.5 41 50.5 41 46V20Z', C.cream) +
    flat('M34 24V48.8C38.5 48 40.2 47 40.2 46V22Z', '#3a2340', 0.2) +
    line('M19.5 26Q30 31.5 40.5 26M19.5 31Q30 36.5 40.5 31M19.5 36Q30 41.5 40.5 36M19.5 41Q30 46.5 40.5 41', tone(C.rope, -0.25), 1.3) +
    shape('M14 14V18C14 24.5 46 24.5 46 18V14Z', C.wood) + oval(30, 14, 16, 5.4, C.woodLight) + oval(30, 14, 4.4, 1.7, C.woodDark, 'stroke-width="1.2"') +
    // Ponta solta com anzol.
    line('M41 38C50 36 54 40 54 45', INK, 1.3) + tube('M54 45V51.5a4 4 0 0 1 -8 0', '#c9ced2', 1.4, 2) ,
  'Molinete leve': reel({ body: '#b9c4cb', spool: C.blue, thread: C.cream, knob: C.iron, scale: 0.88 }),
  'Molinete duplo': reel({ body: C.teal, spool: C.iron, thread: C.yellow, knob: C.woodLight, scale: 1, double: true }),
  'Molinete do mestre':
    reel({ body: C.red, spool: GOLD, thread: '#fff3d6', knob: C.woodDark, scale: 1, double: true, trim: GOLD }) +
    shape('M43 35.5l3.5 5.5l-3.5 5.5l-3.5 -5.5Z', C.shallow, 'stroke-width="1.3"') +
    sparkle(57, 17, 6) + sparkle(9, 12, 4),
};

export const rodIcon = (name: RodName): string => thumb(RODS[name]);
export const reelIcon = (name: ReelName): string => thumb(REELS[name]);
export { bobber };
