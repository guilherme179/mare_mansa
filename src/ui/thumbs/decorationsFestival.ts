import { C, INK, SHADE, ball, contactShadow, dot, flat, ground, line, oval, placed, poly, shape, sparkle, tone, tube, type Point } from './draw';
import { blooms, bush, flower, tuft } from './decorationsExtra';

const ORANGE = '#f0893a';
const PURPLE = '#9b7fd1';
const thin = 'stroke-width="1.2"';
const around = (x: number, y: number, rx: number, ry: number, count: number, turn = 0): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const a = ((i + turn) / count) * Math.PI * 2 - Math.PI / 2;
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] as const;
  });

/** Estrela gordinha de cinco pontas. */
const star = (x: number, y: number, r: number, color: string, waist = 0.5, stroke = 1.2): string => {
  const [out, inner] = [around(x, y, r, r, 5), around(x, y, r * waist, r * waist, 5, 0.5)];
  return shape(poly(...out.flatMap((p, i) => [p, inner[i]!])), color, `stroke-width="${stroke}" stroke-linejoin="round"`);
};

/** Chama de vela ou de fogueira, com a base em (x, y). */
const flame = (x: number, y: number, s: number, color: string, attrs = ''): string =>
  shape(`M${x} ${y}c${-5 * s} 0 ${-6 * s} ${-5 * s} ${-3.4 * s} ${-9 * s}c${1.6 * s} ${-2.4 * s} ${2.6 * s} ${-4.6 * s} ${2.6 * s} ${-8 * s}c${4.4 * s} ${3 * s} ${7 * s} ${7.4 * s} ${6 * s} ${11.6 * s}c${-0.7 * s} ${3.4 * s} ${-2.8 * s} ${5.4 * s} ${-5.2 * s} ${5.4 * s}Z`, color, attrs);

function lightraft(): string {
  const logs = [3, 2, 1, 0].map((i) => {
    const [x, y] = [8 + i * 3.6, 50 - i * 3.3];
    const color = i % 2 ? C.wood : C.woodLight;
    return tube(`M${x} ${y}L${x + 37} ${y + 5}`, color, 3.6) + ball(x + 38, y + 5.2, 2.4, C.cream, thin);
  }).join('');
  const candle = (x: number, y: number, color: string): string =>
    dot(x, y - 9, 5.4, '#ffd877', 5.4, 0.55) + shape(`M${x - 2.9} ${y - 6}h5.8l-.8 6.6q-2.1 .9 -4.2 0Z`, color, thin) + dot(x - 1.3, y - 3, 0.7, '#ffffff', 1.8, 0.6) +
    flame(x - 0.2, y - 6, 0.36, '#ffb43d', 'stroke-width="1"') + dot(x, y - 7.7, 0.8, '#fff6cf', 1.2);
  return (
    ground(C.sand, 48, 31, 11.5) + line('M6 55.4q3.6 -2.6 6.6 .4q3.2 -1.8 5.8 1.2q3.2 -1.2 5.6 1.2', '#7fd6d6', 3.6) + line('M6 55q3.6 -2.6 6.6 .4q3.2 -1.8 5.8 1.2q3.2 -1.2 5.6 1.2', C.foam, 2) +
    contactShadow(42, 56.6, 17, 3) + tube('M22 40V4.5', C.wood, 2) + logs +
    // Vela de pano, com o vento na barriga.
    shape('M24 7C37 13 47.5 24 49.5 38.5Q37 41 24 36.5Z', '#fffaea') + flat('M24 26.6Q36 31 47.6 29.6L49 34.4Q36 36.6 24 32Z', '#8fcfe6') + flat('M24 18Q33 21.4 41.6 20.6L44.4 24.4Q34 26 24 22.4Z', '#8fcfe6') +
    flat('M26 8.4C37 14 47 24.4 48.8 37.8Q46 38.4 43 38.6C43.5 27 36 15 26 8.4Z', SHADE, 0.14) + line('M24 7C37 13 47.5 24 49.5 38.5Q37 41 24 36.5Z', INK, 1.6) +
    shape('M22 5Q28 2 31 5.4Q27 6.6 22 8.4Z', C.teal, thin) + ball(22, 3.8, 1.8, C.yellow, thin) +
    candle(16, 44.6, C.teal) + candle(27, 45.8, C.pink) + candle(38, 47.2, C.yellow) + candle(48, 48.4, C.blue) +
    blooms([[7.6, 45.4, 4.2, C.white], [21.6, 47.4, 3.7, C.white], [32.6, 48.8, 3.7, C.white], [43, 50, 3.7, C.white], [55, 50.2, 4.2, C.white], [57, 43, 3.6, C.white], [11.8, 50.6, 3, C.white]], 1.2)
  );
}

function puppet(): string {
  const skin = '#d99a68';
  const coat = [C.teal, C.yellow, C.pink, PURPLE, C.yellow];
  const panel = (i: number): string => {
    const [t0, t1] = [i / 5, (i + 1) / 5];
    return shape(poly([24.5 + t0 * 13, 34], [24.5 + t1 * 13, 34], [17.5 + t1 * 27, 53.4], [17.5 + t0 * 27, 53.4]), tone(coat[i]!, i > 3 ? -0.2 : 0), 'stroke-width="1"');
  };
  const frill = (y: number, x0: number, x1: number, drop: number, count: number, colors: readonly string[]): string => {
    const step = (x1 - x0) / count;
    return Array.from({ length: count }, (_, i) => shape(`M${(x0 + i * step).toFixed(1)} ${y}h${step.toFixed(1)}v${drop - 1}q${(-step / 2).toFixed(1)} 2.4 ${(-step).toFixed(1)} 0Z`, colors[i % colors.length]!, 'stroke-width=".9"')).join('');
  };
  const canopy = [C.red, C.yellow, C.leafLight, C.blue].map((color, i) => {
    const x = (k: number): number => 43 + k * 4.6;
    return shape(`M52.2 9Q${x(i)} ${i === 0 || i === 3 ? 11 : 9} ${x(i)} 19.6q2.3 -2 4.6 0Q${x(i + 1)} ${i === 3 || i === 0 ? 11 : 9} 52.2 9Z`, color, 'stroke-width="1"');
  }).join('');
  return (
    ground(C.grass, 52, 27, 8.5) + contactShadow(41, 57, 18, 3.4) +
    shape('M11 53V56.4C11 63 51 63 51 56.4V53Z', C.red) + flat('M17 59.8V56.6H23V61ZM29 61.7V58H35V61.6ZM41 60.8V57H46V59Z', C.yellow) + oval(31, 53, 20, 5.2, C.woodLight) +
    // Braços: um acena e o outro segura a sombrinha.
    tube('M49.2 34L52.2 10', C.yellow, 1.3, 2) +
    line('M25 36Q16.5 40 13 33', INK, 7.6) + line('M25 36Q16.5 40 13 33', C.yellow, 5) + line('M37 36Q45 39 48.4 33', INK, 7.6) + line('M37 36Q45 39 48.4 33', C.pink, 5) +
    ball(12, 29.6, 3.3, skin, 'stroke-width="1.3"') + line('M10 27L8.6 24.6M12.2 26.4V23.4M14.4 27.2L15.8 25', INK, 3) + line('M10 27L8.6 24.6M12.2 26.4V23.4M14.4 27.2L15.8 25', skin, 1.3) + ball(49, 31.4, 3.2, skin, 'stroke-width="1.3"') +
    canopy + ball(52.2, 8.6, 1.2, C.yellow, 'stroke-width="1"') +
    [0, 1, 2, 3, 4].map(panel).join('') + frill(41.5, 22, 40, 4, 6, [C.cream, '#ffa9b9']) + frill(51, 16.6, 45.4, 4.6, 9, [C.cream, C.red]) +
    line('M23.4 40.4H38.6', INK, 3.6) + line('M23.4 40.4H38.6', C.yellow, 1.7) +
    // Gola, cabeça e sorriso.
    frill(32, 20.4, 41.6, 4, 7, [C.yellow, C.cream]) +
    [[18.6, 18], [18, 23], [43.4, 18], [44, 23], [20.6, 13.4], [41.4, 13.4]].map(([x, y]) => ball(x!, y!, 3.9, '#54392c', 'stroke-width="1.3"')).join('') +
    shape('M31 9.5C39.5 9.5 43.4 15 43 22C42.6 29.4 38 34 31 34C24 34 19.4 29.4 19 22C18.6 15 22.5 9.5 31 9.5Z', skin) + flat('M42.3 21C42 29 37.6 33.2 31 33.4C37 30 39.4 24 38 13.4C41 15.4 42.4 18 42.3 21Z', SHADE, 0.14) +
    dot(22.8, 25.4, 2.5, '#ee7d6b', 2) + dot(39.2, 25.4, 2.5, '#ee7d6b', 2) +
    [26.2, 35.8].map((x) => oval(x, 19.8, 3, 3.7, C.white, thin) + dot(x + 0.3, 20.2, 1.8, INK, 2.3) + dot(x - 0.4, 19, 0.7, '#ffffff')).join('') +
    line('M22.8 14.6Q25.6 12.6 28.6 14M33.4 14Q36.4 12.6 39.2 14.6', '#4a3226', 1.6) + oval(31, 23.4, 2.1, 1.6, tone(skin, -0.12), 'stroke-width="1"') +
    shape('M23.6 26Q31 28.4 38.4 26Q36.4 32 31 32Q25.6 32 23.6 26Z', '#8f2f33', thin) + flat('M25 27Q31 28.8 37 27L36 29Q31 30.4 26 29Z', C.white) +
    // Cartola torta.
    placed(shape('M-7 -1L-8 -11Q0 -13.4 8 -11L7 -1Z', C.yellow, 'stroke-width="1.4"') + flat('M-3.6 -1L-4.4 -11.7L0 -12.2V-1ZM3.4 -1L4.2 -11.7L7.2 -11L6.3 -1Z', C.red) + shape('M-7.3 -4.4Q0 -2.6 7.3 -4.4L7 -.6H-7Z', C.teal, thin) + oval(0, 0, 13, 2.5, C.red, 'stroke-width="1.4"'), 31.6, 12.2, 0.82, 5) +
    flower(37.4, 9.6, 3.4, C.pink, 1.1) + sparkle(7, 14, 4.4)
  );
}

/** Lanterna de papel: o gancho em (x, y). */
function lantern(x: number, y: number, s: number, color: string, glow: string, long = false): string {
  const [w, h] = long ? [4.4, 12] : [6, 9.6];
  /** Medidas com uma casa só: o desenho repete muito. */
  const p = (parts: TemplateStringsArray, ...values: number[]): string => String.raw(parts, ...values.map((v) => Math.round(v * 10) / 10));
  const cap = (y: number): string => p`M${-w * 0.5} ${y}h${w}v1.8h${-w}Z`;
  return placed(
    line('M0 -2V2', INK, 1.3) + line(p`M0 ${h + 3}V${h + 6}`, color, 1.8) +
      shape(p`M${-w * 0.45} 2.6C${-w * 1.25} ${h * 0.35} ${-w * 1.25} ${h * 0.85} ${-w * 0.45} ${h + 1.4}H${w * 0.45}C${w * 1.25} ${h * 0.85} ${w * 1.25} ${h * 0.35} ${w * 0.45} 2.6Z`, color, 'stroke-width="1.4"') +
      flat(p`M${-w * 0.86} ${h * 0.4}H${w * 0.86}Q${w * 1.1} ${h * 0.6} ${w * 0.86} ${h * 0.84}H${-w * 0.86}Q${-w * 1.1} ${h * 0.6} ${-w * 0.86} ${h * 0.4}Z`, glow) +
      dot(-w * 0.3, h * 0.6, 1.8, '#fffbe6', h * 0.17) + shape(cap(1.6) + cap(h + 0.6), C.yellow, 'stroke-width="1"'),
    x, y, s, 0, 1.4,
  );
}

function lanterntree(): string {
  const bark = '#8a5a44';
  const limbs = 'M31 40C28 30 20 26 10.5 21M31.5 38C28 26 25 17 22 9.5M33 38C36 26 40 18 43 8.5M33.5 40C38 31 45 27 54.5 22M32 38C32 32 32.6 27 33 21';
  const crown = (x: number, y: number, color: string): string =>
    placed(shape('M-7 2.4Q-9 -2 -4.4 -2.8Q-1 -6.4 2.6 -3.4Q8.4 -3.8 7.2 2Q3 4.6 0 2.8Q-4 4.8 -7 2.4Z', color) + flat('M-6 .6Q-5.6 -2 -3.4 -2Q-1 -4.6 1.6 -2.6Q0 -.4 -6 .6Z', tone(color, 0.35)), x, y, 1);
  const glow = [[9.4, 30], [21.6, 18.4], [43.6, 18], [54.4, 31], [32.6, 30]].map(([x, y]) => dot(x!, y!, 10.4, '#ffd877', 10, 0.28)).join('');
  return (
    ground(C.grass, 53, 28, 8) + dot(31, 54, 20, '#ffe08a', 5, 0.5) + contactShadow(41, 55, 13, 2.8) +
    glow + line(limbs, INK, 6) + shape('M22 56.4Q27 53 27.4 46Q27.6 41 28.4 37H36.4Q36.6 45 37.4 49Q38.6 54 43 56.4Q38 57 36 55.4Q34 59 31.6 55.8Q28 58.4 22 56.4Z', bark) + line(limbs, bark, 3.4) + flat('M35.6 38Q35.6 47 36.8 50.4Q37.8 54 40.4 55.8Q37.4 55.8 35.8 54.4Q33 48 33 38Z', SHADE, 0.24) +
    line('M30.6 41Q30.4 47 28.8 51.6', tone(bark, 0.35), 1.3) +
    crown(9, 19, C.leaf) + crown(21, 7.5, C.leafLight) + crown(43.5, 7, C.leaf) + crown(55, 20, C.leafLight) + crown(33, 18.4, C.leaf) +
    lantern(9.4, 23, 0.98, C.teal, '#aef0dc') + lantern(21.6, 12, 0.9, ORANGE, '#ffe28a') + lantern(43.6, 11.4, 0.92, C.red, '#ffb28a') + lantern(54.4, 24, 0.98, C.pink, '#ffdbe0') + lantern(32.6, 22.6, 1, C.yellow, '#fff3b4') + lantern(19.6, 29.6, 0.8, PURPLE, '#e2d2fa', true) + lantern(45, 29.6, 0.8, C.blue, '#bfe4fa', true) +
    blooms([[12, 54.6, 3.2, C.white], [51, 54.6, 3.2, C.yellow]], 1.1) + tuft(17, 58.4) + sparkle(56, 9, 3.8) + sparkle(8, 9, 3.4)
  );
}

function cauldron(): string {
  const iron = '#515a63';
  const pale = '#7f8a94';
  const steam = 'M26 21C20 17 31 13.4 25.6 8C23.6 5.8 25 3.6 27.4 2.6M36.4 20C31.6 16 41 12.8 36.8 7.6C35 5.4 36.4 3.4 38.4 2.6';
  const basket = (x: number, y: number): string => shape(`M${x - 7} ${y}H${x + 7}L${x + 5.4} ${y + 7}Q${x} ${y + 9} ${x - 5.4} ${y + 7}Z`, C.woodLight, 'stroke-width="1.4"') + line(`M${x - 5.6} ${y + 3.6}H${x + 5.6}M${x - 2} ${y + 1}L${x - 1.6} ${y + 7.6}M${x + 2} ${y + 1}L${x + 1.6} ${y + 7.6}`, tone(C.woodLight, -0.35), 1);
  const carrot = (x: number, y: number, turn: number): string => placed(line('M0 0L-2 -4.6M0 0V-5.4M0 0L2.2 -4.4', INK, 3) + line('M0 0L-2 -4.6M0 0V-5.4M0 0L2.2 -4.4', C.leaf, 1.6) + shape('M-2.5 0Q0 -1.6 2.5 0L.6 8H-.6Z', ORANGE, thin), x, y, 1, turn, 1.2);
  return (
    ground(C.grass, 50.5, 31, 10.5) + dot(31, 52, 23, '#8a5a3c', 6.4, 0.85) +
    [[19, 51.4, 1], [43.6, 51.4, 1], [31, 53, 1.25]].map(([x, y, s]) => flame(x!, y! + 2, s!, ORANGE, thin) + flame(x!, y! + 1.8, s! * 0.6, '#ffd65c', 'stroke="none"')).join('') +
    [[12.6, 50, 5], [49.4, 50, 5], [24.6, 53.8, 4.6], [38, 54, 4.6]].map(([x, y, rx], i) => oval(x!, y!, rx!, 3.8, i % 2 ? C.stone : C.stoneDark, 'stroke-width="1.4"') + dot(x! - 1.4, y! - 1.4, rx! * 0.4, tone(C.stone, 0.5), 0.9)).join('') +
    // Panelão.
    line('M8.6 31.6C3.4 31 3.6 39 9 38.6M53.4 31.6C58.6 31 58.4 39 53 38.6', INK, 4) + line('M8.6 31.6C3.4 31 3.6 39 9 38.6M53.4 31.6C58.6 31 58.4 39 53 38.6', C.yellow, 1.7) +
    shape('M10.4 27C4.6 38 10 50.4 31 50.4C52 50.4 57.4 38 51.6 27Z', iron) + flat('M50.8 27.6C56 38.4 50 49.6 31 49.8C44 46 47.4 37 44 28.6Z', SHADE, 0.3) + line('M11.8 34C11 39 13 43.4 17 45.6', tone(iron, 0.45), 2.4) + line('M8.4 38.4Q31 45.6 53.6 38.4', pale, 1.6) +
    oval(31, 26, 22.4, 7.6, pale) + oval(31, 26.2, 18.8, 5.6, ORANGE, 'stroke-width="1.4"') + dot(27, 25.2, 12.6, '#ffb75c', 3) +
    ball(21.4, 26.4, 2, C.red, 'stroke-width=".9"') + oval(29, 28.6, 2.6, 1.6, '#ffe9b0', 'stroke-width=".9"') + oval(38.6, 28, 2.4, 1.5, '#ffd05a', 'stroke-width=".9"') + shape('M24.6 24q2 -2 4 0q-2 1.6 -4 0Z', C.leafLight, 'stroke-width=".8"') + ball(34, 24, 1.4, '#ffd89a', 'stroke-width=".8"') +
    // Colher e vapor.
    line('M41.6 26.6L54 7', INK, 6) + line('M41.6 26.6L54 7', C.woodLight, 3.2) + line('M42.2 24.4L52.4 8.2', tone(C.woodLight, 0.45), 1) +
    line(steam, '#a9a2a6', 5) + line(steam, '#fdf8ec', 3.2) +
    [[8.6, 48.4], [13.6, 48.2], [11, 45.6]].map(([x, y]) => ball(x!, y!, 3, C.red, thin) + line(`M${x! - 1.6} ${y! - 2.6}h3.2`, C.leaf, 1.5)).join('') + basket(11.2, 50) +
    carrot(50, 47, -12) + carrot(54.4, 47, 10) + basket(52.2, 50.4)
  );
}

function bonfire(): string {
  const log = (x0: number, y0: number, x1: number, y1: number, color: string): string => tube(`M${x0} ${y0}L${x1} ${y1}`, color, 4.6) + ball(x1, y1, 2.8, '#f0c994', thin) + dot(x1, y1, 1.1, C.wood);
  const flags = [C.yellow, C.red, C.teal, C.pink, C.white, C.blue, C.yellow];
  return (
    ground(C.sand, 51, 30.5, 10.5) + contactShadow(42, 55, 18, 4) + dot(32, 28, 21, '#ffc65c', 21, 0.3) +
    tube('M7 50V8M57 50V8', C.wood, 2) + ball(7, 6.6, 2.2, C.yellow, thin) + ball(57, 6.6, 2.2, C.yellow, thin) + line('M7 9.5Q32 17.4 57 9.5', INK, 1.3) +
    flags.map((color, i) => {
      const t = (i + 0.5) / 7;
      const [x, y] = [7 + t * 50, 9.5 + 15.8 * t * (1 - t)];
      return shape(`M${(x - 3).toFixed(1)} ${y.toFixed(1)}h6l-3 7Z`, color, 'stroke-width="1.1"');
    }).join('') +
    [[10.6, 51], [53.4, 51], [16.8, 46.4], [47.2, 46.4]].map(([x, y], i) => oval(x!, y!, 4.6, 3.4, i % 2 ? C.stone : C.stoneDark, 'stroke-width="1.4"')).join('') +
    flame(31.4, 46, 1.92, C.red) + flame(21.6, 45.6, 0.98, '#f2703a', thin) + flame(42.4, 45.6, 0.98, '#f2703a', thin) + flame(31.8, 46.4, 1.4, '#ff9a3a', 'stroke="none"') + flame(26, 46.4, 0.7, '#ffb84a', 'stroke="none"') + flame(37.4, 46.4, 0.72, '#ffb84a', 'stroke="none"') + flame(32, 46.4, 0.84, '#ffe27a', 'stroke="none"') +
    // Toras empilhadas em cruz.
    log(43, 43.6, 21, 46, C.wood) + log(20, 43, 44, 47, C.woodLight) + log(47, 48.4, 17.6, 52.4, C.wood) + log(16.6, 48.4, 47.4, 53.4, C.woodLight) +
    [[22.4, 57.6, 4.4], [32, 59.4, 4.8], [41.8, 58, 4.4], [14, 55.6, 4], [50.4, 55.6, 4]].map(([x, y, rx], i) => oval(x!, y!, rx!, 3.1, i % 2 ? C.stoneDark : tone(C.stone, 0.18), 'stroke-width="1.4"') + dot(x! - 1.2, y! - 1.1, rx! * 0.42, tone(C.stone, 0.55), 0.8)).join('') +
    dot(21, 24, 1.1, '#ffd65c') + dot(43.4, 21.6, 1.2, '#ffd65c') + dot(46, 30, 0.9, ORANGE) + dot(18.4, 32, 0.9, ORANGE)
  );
}

function kites(): string {
  const bow = (x: number, y: number, turn: number, color: string): string => placed(shape('M0 0L-3.6 -2.2V2.2ZM0 0L3.6 -2.2V2.2Z', color, 'stroke-width="1"'), x, y, 1, turn, 1);
  const string = 'M32 24.6Q27 24 18 18M32 24.6Q38 25.4 47 27.6M32 24.6Q32 18 33.4 11';
  const mast = [C.red, C.white, C.red, C.white, C.red].map((color, i) => shape(poly([30.2 - i * 0.05, 52 - i * 5.4], [33.8 + i * 0.05, 52 - i * 5.4], [33.8, 46.6 - i * 5.4], [30.2, 46.6 - i * 5.4]), color, thin)).join('');
  return (
    ground(C.grass, 53, 26, 8) + contactShadow(40, 55, 12, 2.8) + line(string, INK, 1.2) +
    mast + ball(32, 24, 2.4, C.yellow, 'stroke-width="1.3"') +
    shape('M23 52.4V55.4Q32 60.4 41 55.4V52.4Z', C.stoneDark) + oval(32, 52.4, 9, 3, tone(C.stone, 0.35)) + shape('M30.2 52.6V48H33.8V52.6Q32 53.6 30.2 52.6Z', C.red, thin) +
    // Losango, com a rabiola de laços.
    line('M14.6 32.6C18 36 10 39 13 43.6C15 46.6 11 48.4 10.6 50', INK, 1.4) + bow(15.2, 36, 24, C.red) + bow(12.4, 41.2, -20, C.yellow) + bow(12.6, 46.6, 20, C.teal) +
    placed(flat('M0 -15.4V-3H-10.4Z', C.red) + flat('M0 -15.4L10.4 -3H0Z', C.yellow) + flat('M-10.4 -3H0V15Z', C.teal) + flat('M0 -3H10.4L0 15Z', C.cream) + line('M0 -15.4V15M-10.4 -3H10.4', INK, 1) + line('M0 -15.4L10.4 -3L0 15L-10.4 -3Z', INK, 1.7), 15.6, 18, 1, 5) +
    // Pipa de seis lados.
    line('M49.4 38.4C46 42 53.6 44 50.4 48.4C49 50.6 51.6 52 51.4 53.4', INK, 1.4) + bow(48.8, 42, -20, C.blue) + bow(51.6, 46.4, 20, C.pink) + bow(50.4, 51, -12, C.white) +
    placed([-1, 1].map((s) => shape(`M${s * 9.6} -4L${s * 13.4} -1.6L${s * 8.8} .8ZM${s * 8.6} 2L${s * 12} 4.8L${s * 7} 6.4Z`, C.pink, 'stroke-width="1"')).join('') + shape('M-6.4 -10.4H6.4L10 -3L5.4 10.4H-5.4L-10 -3Z', C.blue) + flat('M-9.6 -3H9.6L7.8 3.6H-7.8Z', C.white) + line('M-6.4 -10.4H6.4L10 -3L5.4 10.4H-5.4L-10 -3Z', INK, 1.6) + star(0, 0, 5.4, C.yellow, 0.55, 1), 48.4, 28, 1, -7) +
    // Peixe de pano no alto.
    placed(shape('M10 0L18.4 -6.4Q15.6 0 18.4 6.4Z', C.red) + shape('M-3 -5.4Q3 -11.4 6 -4.6Z', C.red, 'stroke-width="1.4"') + shape('M-12 -5.4C-3 -7.4 6 -5 12 -1.4V1.4C6 5 -3 7.4 -12 5.4Z', ORANGE) + flat('M-3.6 -6Q-1.6 0 -3.6 6L.2 5.6Q2 0 .2 -5.6ZM5 -4.4Q6.4 0 5 4.4L8 3.2Q9 0 8 -3.2Z', C.cream) + flat('M-11 2.6C-3 5 6 3.6 11.6 .4V1.4C6 5 -3 7 -11.4 5.2Z', SHADE, 0.2) + oval(-12, 0, 2.2, 5.6, C.cream, 'stroke-width="1.4"') + ball(-7.4, -1.8, 1.9, C.white, 'stroke-width="1"') + dot(-7.6, -1.7, 1, INK), 41, 9.2, 0.94, -5) +
    blooms([[21, 56, 3.3, C.yellow], [43.6, 56, 3.3, C.pink], [32, 58.6, 3.3, C.white]], 1.1)
  );
}

function flowerclock(): string {
  const [x, y, rx, ry] = [32, 29.6, 27.6, 24.4];
  const petals = [C.pink, '#ffc3cf', C.white, C.yellow];
  const slices = Array.from({ length: 12 }, (_, i) => {
    const [p, q] = [around(x, y, 17.6, 15.2, 12, i)[0]!, around(x, y, 17.6, 15.2, 12, i + 1)[0]!];
    return i % 2 ? flat(poly([x, y], p, q), '#a9dc72') : '';
  }).join('');
  const hand = (turn: number, length: number, w: number): string =>
    placed(shape(`M${-w} 2.4L${-w * 0.8} ${-length + 5}H${-w * 2.6}L0 ${-length - 1}L${w * 2.6} ${-length + 5}H${w * 0.8}L${w} 2.4Z`, C.white, 'stroke-width="1.3"'), x, y, 1, turn, 1.3);
  const wing = (s: number): string => shape(`M0 0C${s * 2} -6 ${s * 7} -6.4 ${s * 6.4} -1.8C${s * 6} .8 ${s * 2} 1 0 0Z`, ORANGE, 'stroke-width="1"') + shape(`M0 0C${s * 3} 0 ${s * 5.4} 1.6 ${s * 4} 4C${s * 2.6} 5.4 ${s * 0.6} 3 0 0Z`, C.yellow, 'stroke-width="1"');
  return (
    ground(C.grass, 52, 30.5, 9.6) + contactShadow(42, 55, 21, 4.6) +
    // Mureta de pedra embaixo do mostrador inclinado.
    shape(`M4.4 ${y}V40C5 62 59 62 59.6 40V${y}Z`, tone(C.stone, 0.2)) + flat('M59 34V40C58 52 50 56.6 41 57.4Q52 50 53 38Z', SHADE, 0.25) + line('M12.4 46V52.4M21 52V56.6M31.6 54V58.4M42 52.4V57M51 46.6V52.8', tone(C.stone, -0.32), 1.2) +
    oval(x, y, rx, ry, C.cream) + oval(x, y, rx - 2.6, ry - 2.4, '#8a5a3c', thin) +
    around(x, y, 21.6, 18.8, 20).map(([px, py], i) => ball(px, py, 3.5, petals[i % 4]!, 'stroke-width="1.1"')).join('') +
    oval(x, y, 17.6, 15.2, C.leafLight, 'stroke-width="1.3"') + slices +
    around(x, y, 14.6, 12.5, 12).map(([px, py], i) => (i % 3 ? dot(px, py, 1.2, C.red) : '')).join('') + around(x, y, 13.8, 11.8, 4).map(([px, py]) => flower(px, py, 3.7, C.yellow, 1.1)).join('') +
    hand(-58, 10, 1.3) + hand(38, 14.4, 1.1) + ball(x, y, 2.7, C.yellow, 'stroke-width="1.3"') +
    placed(wing(-1) + wing(1) + line('M0 -1.6V3.6', INK, 1.8), 42.6, 17.4, 0.86, 30, 1) +
    bush(9.6, 53.4, 6.4, 4.4, 7, C.leaf) + bush(54.6, 53.4, 6.4, 4.4, 7, C.leaf) + blooms([[8, 52, 3.3, C.white], [13.4, 55.6, 3, C.pink], [53, 55.4, 3.2, C.yellow], [57, 51.6, 3, C.white]], 1.1)
  );
}

function trophy(): string {
  const gold = C.yellow;
  const deep = tone(gold, -0.24);
  const tie = (x: number, s: number, color: string): string =>
    shape(`M${x} 27Q${x + s * 1.6} 33 ${x - s * 0.6} 38.6L${x + s * 2} 37.4L${x + s * 3.8} 39.6Q${x + s * 5} 33 ${x + s * 2.6} 27Z`, tone(color, -0.16), thin) + shape(`M${x} 26.4Q${x - 6} 20.4 ${x - 6.4} 25.4Q${x - 6} 30.4 ${x} 26.4Q${x + 6} 20.4 ${x + 6.4} 25.4Q${x + 6} 30.4 ${x} 26.4Z`, color, thin) + ball(x, 26.4, 1.6, tone(color, 0.2), 'stroke-width="1"');
  const loops = 'M17 25C7.4 23 7 35.4 20.6 36.4M47 25C56.6 23 57 35.4 43.4 36.4';
  return (
    ground(C.grass, 53, 28, 8.4) + contactShadow(44, 57, 16, 3) +
    // Pedestal de madeira.
    shape('M14 55.6H50V59.4Q32 64 14 59.4Z', C.wood) + shape('M17 47.6H47V56Q32 60 17 56Z', C.woodLight) + flat('M46.4 48V55.8Q42 57 38.4 57.4V48Z', SHADE, 0.24) + shape('M15 45Q32 41.6 49 45V48.4Q32 52.4 15 48.4Z', C.wood) + dot(28, 45.4, 11, tone(C.wood, 0.4), 1.3) +
    shape('M26.4 51.4H37.6V56.6Q32 57.6 26.4 56.6Z', gold, thin) + star(32, 54, 2.3, C.white, 0.5, 0.8) +
    line('M19 45.4q-3 -4 -1.6 -7.6M45 45.4q3 -4 1.6 -7.6', INK, 1) + [[18.2, 43.4, -50], [16.8, 39.4, -20], [21.4, 43.8, 20], [45.8, 43.4, 50], [47.2, 39.4, 20], [42.6, 43.8, -20]].map(([a, b, t]) => placed(shape('M0 2Q-2.6 -1 0 -4.4Q2.6 -1 0 2Z', C.leaf, 'stroke-width="1"'), a!, b!, 1, t!, 1)).join('') +
    // Taça com alças.
    line(loops, INK, 5.4) + line(loops, deep, 2.8) +
    shape('M24.6 46Q25.4 42.4 30 41.4L30.4 38H33.6L34 41.4Q38.6 42.4 39.4 46Q32 48.4 24.6 46Z', gold, 'stroke-width="1.4"') + flat('M38.6 45.6Q37.6 43 33.4 42L33 38.4H31.8V46.8Q36 46.8 38.6 45.6Z', SHADE, 0.2) +
    shape('M14.6 21.6C15 33 21.4 39.6 32 39.6C42.6 39.6 49 33 49.4 21.6Z', gold) + flat('M48.6 22.4C48 33 42 38.6 33 39C40.6 35 43.4 29 43 22.4Z', '#c9772b', 0.55) + line('M18 25.6C18.8 30.4 21 33.6 24 35.6', '#fff1bd', 2.4) + star(32.4, 32, 4.8, '#ffe9a6', 0.5, 1.1) +
    oval(32, 21.4, 17.6, 4.9, '#ffe08a') + oval(32, 21.6, 14.8, 3.6, C.shallow, thin) + line('M20 21.6q2.4 -1.6 4.8 0M40 22q2.2 -1.4 4.4 0', C.foam, 1.4) +
    // Veleiro.
    tube('M32 18.6V3', C.wood, 1.2, 2) + shape('M30.6 4.6C25 8 21.6 12 21 16.8Q26 17.8 30.6 16.8Z', '#fffaea', 'stroke-width="1.4"') + shape('M33.6 6C38.4 9 41 12.6 41.4 16.8Q37 17.6 33.6 16.8Z', '#f5a3a0', 'stroke-width="1.4"') +
    shape('M20 18Q32 20.4 44.6 17.4Q43 23 38.6 24.2H26Q21.6 23 20 18Z', C.red, 'stroke-width="1.4"') + line('M21 18.8Q32 21 43.6 18.4', C.cream, 1.5) + shape('M32 2.6Q28.4 1 26.6 3Q29 4 32 5.4Z', C.teal, 'stroke-width="1"') +
    tie(9.8, -1, C.red) + tie(54.2, 1, C.blue) + sparkle(12, 12.6, 4.6) + sparkle(53, 11, 3.8)
  );
}

function seatree(): string {
  const tier = (y: number, half: number, rise: number, color: string): string => {
    const n = 5;
    const low = Array.from({ length: n }, (_, i) => {
      const x1 = 32 + half - ((i + 1) / n) * half * 2;
      const mid = 32 + half - ((i + 0.5) / n) * half * 2;
      const drop = 2.6 - Math.abs(i - 2) * 1.1;
      return `Q${mid.toFixed(1)} ${(y + drop + 3.4).toFixed(1)} ${x1.toFixed(1)} ${(y + (i < 2 ? 1.2 : i === n - 1 ? 0 : 0.6)).toFixed(1)}`;
    }).join('');
    return shape(`M32 ${y - rise}Q${32 + half * 0.36} ${y - rise * 0.4} ${32 + half} ${y}${low}Q${32 - half * 0.36} ${y - rise * 0.4} 32 ${y - rise}Z`, color) + flat(`M33 ${y - rise + 2}Q${32 + half * 0.36} ${y - rise * 0.36} ${32 + half - 2.4} ${y + 0.6}Q${32 + half * 0.5} ${y + 3.4} ${32 + half * 0.24} ${y + 1.6}Q${32 + half * 0.3} ${y - rise * 0.3} 33 ${y - rise + 2}Z`, SHADE, 0.2);
  };
  const drift = (d: string): string => tube(d, '#d8c4a4', 1.9, 2.2);
  const garland = 'M17.6 41.6Q32 49.4 48.4 39.4M21 30.6Q32 37 44.4 28.4M25.6 20Q32 23.8 39 18.4';
  const buoy = (x: number, y: number, color: string): string => ball(x, y, 2.9, color, thin) + line(`M${x - 2.6} ${y + 0.2}Q${x} ${y + 1.4} ${x + 2.6} ${y + 0.2}`, C.white, 1.5) + dot(x - 1, y - 1.3, 0.6, '#ffffff');
  const shell = (x: number, y: number, color: string): string => placed(shape('M0 3.4L-3.6 -.6Q-3.4 -3.6 0 -3.6Q3.4 -3.6 3.6 -.6Z', color, 'stroke-width="1"') + line('M0 3V-2.8M-.4 2.8L-2 -1.8M.4 2.8L2 -1.8', tone(color, -0.35), 0.7), x, y, 1, 0, 1);
  const gift = (x: number, y: number, w: number, h: number, color: string, bow: string): string =>
    shape(`M${x} ${y}h${w}v${h}h${-w}Z`, color, 'stroke-width="1.4"') + flat(`M${x + w * 0.38} ${y + 0.6}h${w * 0.24}v${h - 1.2}h${-w * 0.24}Z`, bow) + shape(`M${x + w / 2} ${y}q-5 -5.4 -5 -1.4q1 2 5 1.4q5 -5.4 5 -1.4q-1 2 -5 1.4Z`, bow, 'stroke-width="1"');
  return (
    ground(C.sand, 52, 29, 9) + contactShadow(43, 54, 18, 3.8) + shape('M28.6 46H35.4L36.4 54Q32 56 27.6 54Z', '#cdb696', 'stroke-width="1.4"') +
    drift('M14 42L7.6 43.6M50 42L57 43') + tier(46.4, 23.4, 21, C.pine) +
    drift('M18 30.4L11.6 31.2M46 30.4L52.4 29.6') + tier(34.6, 18.4, 17, tone(C.pine, 0.1)) + tier(23.8, 13, 15, tone(C.pine, 0.2)) +
    line(garland, INK, 2.8) + line(garland, C.rope, 1.4) +
    [[19.6, 42.6], [27.6, 45.2], [36.6, 44.8], [44.6, 41.8], [25.4, 32.8], [35.4, 33.2], [42, 30.2], [29, 21.4], [36, 20.4]].map(([x, y], i) => dot(x!, y!, 2, '#ffe27a', 2, 0.45) + ball(x!, y!, 1.25, i % 2 ? '#fff2b0' : '#ffd24d', 'stroke-width=".7"')).join('') +
    buoy(23.4, 38.6, C.red) + buoy(40, 37.6, C.yellow) + buoy(31.4, 28.2, C.teal) + buoy(32, 40.6, C.teal) + buoy(37.4, 25.4, C.red) + shell(27.4, 26.2, C.pink) + shell(45.6, 46.2, C.pink) + shell(17.6, 46.8, C.cream) + shell(32.6, 15.6, C.cream) +
    star(32, 8, 7.4, '#ffa04d', 0.46, 1.5) + [[32, 4.4], [32, 8.4], [28.6, 7.2], [35.4, 7.2], [30.2, 11], [33.8, 11]].map(([x, y]) => dot(x!, y!, 0.6, '#fff1d0')).join('') +
    gift(9.6, 49.6, 11.4, 9, C.red, C.cream) + gift(43, 50.4, 12, 8, C.teal, C.yellow) + gift(27.4, 52.6, 8.6, 8, C.yellow, C.red) + sparkle(51.4, 11, 4.2) + sparkle(12, 14, 3.6)
  );
}

/** Prêmios das festas. */
export const FESTIVAL_DRAWINGS = {
  lightraft: lightraft(),
  puppet: puppet(),
  lanterntree: lanterntree(),
  cauldron: cauldron(),
  bonfire: bonfire(),
  kites: kites(),
  flowerclock: flowerclock(),
  trophy: trophy(),
  seatree: seatree(),
};
