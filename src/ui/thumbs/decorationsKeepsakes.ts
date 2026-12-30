import { C, INK, SHADE, ball, contactShadow, dot, flat, ground, group, line, miniFish, oval, placed, poly, shape, sparkle, tone, tube, xy, type Point } from './draw';
import { box, castShadow, front, view } from './house';

const ROSE = '#e8697d';
const GOLD = '#f2b632';
const THIN = 'stroke-width="1.2"';

/** Florzinha de cinco pétalas, sem contorno em cada uma. */
const bloom = (x: number, y: number, r: number, color: string): string =>
  [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    return oval(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, r * 0.5, color, 'stroke-width=".9"');
  }).join('') + dot(x, y, r * 0.42, '#ffd45e');

/** Estrela de cinco pontas. */
const star = (x: number, y: number, r: number, color: string): string => {
  const points = Array.from({ length: 10 }, (_, i): Point => {
    const [a, k] = [-Math.PI / 2 + (i / 10) * Math.PI * 2, i % 2 ? r * 0.5 : r];
    return [x + Math.cos(a) * k, y + Math.sin(a) * k];
  });
  return shape(poly(...points), color, 'stroke-width="1.3"');
};

function fairstall(): string {
  const v = view(9, 42);
  const [w, d] = [38, 15];
  const count = 7;
  // Toldo: de trás, no alto, até a beira da frente.
  const at = (i: number, t: number): Point => v(-2 + (i / count) * (w + 4), 34 - t * t * 3.5 - t * 3.5, d + 2 - t * (d + 1));
  const stripes = Array.from({ length: count }, (_, i) => {
    const color = i % 2 ? C.cream : ROSE;
    const [p, q] = [at(i, 1), at(i + 1, 1)];
    return (
      shape(`M${xy(at(i, 0))}L${xy(at(i + 1, 0))}Q${xy(at(i + 1, 0.55))} ${xy(q)}L${xy(p)}Q${xy(at(i, 0.55))} ${xy(at(i, 0))}Z`, tone(color, 0.08), THIN) +
      shape(`M${xy(p)}L${xy(q)}v2.6Q${xy([(p[0] + q[0]) / 2 + 0.4, (p[1] + q[1]) / 2 + 6])} ${xy([p[0], p[1] + 2.6])}Z`, tone(color, -0.1), THIN)
    );
  }).join('');
  const post = (x: number, z: number, h: number): string => tube(`M${xy(v(x, 0, z))}L${xy(v(x, h, z))}`, C.white, 1.5, 2.2);
  return (
    ground(C.grass, 49, 30.5, 11.5) + castShadow(v, w, d, 7) +
    post(1, d, 32) + post(w - 1, d, 32) +
    box(v, [0, 0, 0], [w, 12, d], C.woodLight) +
    line([1, 2, 3, 4, 5].map((i) => `M${xy(v((i * w) / 6, 0))}L${xy(v((i * w) / 6, 12))}`).join(''), tone(C.woodLight, -0.3), 1) +
    [0, 1, 2, 3, 4, 5].map((i) => shape(poly(v((i * w) / 6, 12), v(((i + 1) * w) / 6, 12), v(((i + 0.5) * w) / 6, 6.5)), i % 2 ? C.cream : ROSE, 'stroke-width="1"')).join('') +
    // Caixote com peixe no gelo.
    box(v, [1.5, 12, 1], [14, 2.6, 11], C.teal, THIN) +
    dot(18, 26.5, 5.5, '#eefaff', 2.2) + dot(23, 24.8, 4, '#ffffff', 1.8) +
    miniFish(17.5, 25.6, 0.52, '#f08a72', 14) + miniFish(22, 23.4, 0.52, C.fish, 14) +
    // O caderno azul, aberto.
    group(shape('M26.5 30.6L33.6 24.4L43 27.4L36.2 34Z', C.blue, THIN) + shape('M27.8 30.2L33.7 25Q36 25 38 26.4L32 31.8Q30 30.4 27.8 30.2Z', '#ffffff', 'stroke-width=".9"') + shape('M32 31.8L38 26.4Q40 26.6 41.8 27.8L36 33Q34 31.8 32 31.8Z', C.cream, 'stroke-width=".9"') +
    line('M30.4 29.6l4 -3.4M32 30l3.8 -3.2', C.blue, 0.9) + line('M35.8 31.4l3.4 -3', C.red, 1.2), 'transform="translate(-1 2)"') +
    // Balança de pratos.
    tube('M46.4 36V26', GOLD, 1.2, 2) + line('M42 28.6L51 25', INK, 2.6) + line('M42 28.6L51 25', GOLD, 1.2) +
    shape('M39.4 32.4H45.4Q42.4 35.6 39.4 32.4Z', GOLD, THIN) + shape('M48 29.4H54Q51 32.6 48 29.4Z', GOLD, THIN) + line('M42 28.6l-1.8 3.8M42 28.6l2 3.8M51 25l-1.8 4M51 25l2 4', INK, 0.8) +
    post(0.5, 0, 27) + post(w - 0.5, 0, 27) + stripes +
    // Balde de sardinha.
    placed(miniFish(0, 0, 0.62, C.fish, 74), 15.5, 47.6, 1) + placed(miniFish(0, 0, 0.62, C.fish, 108), 19.6, 48, 1) +
    shape('M11.5 49.5H23.5L22 59Q17.5 61 13 59Z', C.blue) + flat('M20.6 50.2H22.8L21.4 58.6Q20 59.4 18.8 59.6Z', SHADE, 0.25) + line('M12 49.6H23', tone(C.blue, 0.5), 1.4)
  );
}

function clayoven(): string {
  const clay = '#db8f60';
  const brick = '#b9683f';
  const arch = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const p = (k: number, r: number): Point => [28 - Math.cos((k / 7) * Math.PI) * r, 46 - Math.sin((k / 7) * Math.PI) * r * 1.05];
    return shape(poly(p(i, 9), p(i, 13.2), p(i + 1, 13.2), p(i + 1, 9)), i % 2 ? brick : tone(brick, 0.22), 'stroke-width="1.1"');
  }).join('');
  const log = (x: number, y: number): string => ball(x, y, 3.5, C.wood, 'stroke-width="1.4"') + dot(x, y, 2.2, '#f0c890') + dot(x, y, 0.8, C.wood);
  return (
    ground(C.grass, 50, 30.5, 11) + contactShadow(40, 54, 21, 6) +
    // Mancebo com o chapéu grande demais.
    tube('M55 53V18', C.woodDark, 2.2) +
    shape('M8 43V50C8 60 50 60 50 50V43Z', C.stone) + flat('M49.4 45V50C49 55 42 57 35 57.6Q41 53 41 48.5Z', SHADE, 0.28) + line('M8.6 50Q14 56.4 27 57M15 47V54M40 48V55.5M45.5 46V53.5', tone(C.stone, -0.35), 1.1) +
    oval(29, 43, 22.5, 7, C.cream) +
    shape('M10 42.5C8.6 22 18 11.5 29 11.5C40 11.5 49.4 22 48 42.5Q29 51 10 42.5Z', clay) +
    flat('M37 13.6C45.4 18.6 48.6 29 47.4 42.2Q43 44.4 38 45.4Q44 30 37 13.6Z', SHADE, 0.24) + flat('M13 34C13.6 24 19 17 26 15.4C20 21 17.6 27 17.4 35.6Q15 37 13 34Z', tone(clay, 0.4)) +
    shape('M24.6 13V6.6H33.4V13Q29 15 24.6 13Z', brick) + shape('M23 6.8Q29 9.6 35 6.8V4.2Q29 1.8 23 4.2Z', clay) + dot(29, 4.4, 3.8, C.woodDark, 1) +
    [[11.6, 38.6], [14.8, 41.2], [44, 41], [46.8, 38.2]].map(([x, y], i) => shape(`M${x} ${y! - 2.2}l2.2 2.2l-2.2 2.2l-2.2 -2.2Z`, i % 2 ? C.yellow : C.blue, 'stroke-width="1"')).join('') +
    shape('M18.6 46.4A9.4 9.8 0 0 1 37.4 46.4Q28 50 18.6 46.4Z', '#3b2019') + dot(28, 46, 7.6, '#d9481f', 5.6) +
    shape('M21.6 47.2C20.6 42.6 24 42.4 23.8 38.8C26.6 40.4 26.4 42 27.2 42.8C28 40 27.6 38 29.6 35.8C30.4 39.4 33.4 40.4 33.2 43C34 42.4 34 41.4 34.4 40.8C36 43.6 35.6 46 34.6 47.4Q28 49.4 21.6 47.2Z', '#ff8a2e', 'stroke="#a8361a" stroke-width="1.1"') + flat('M25 47.6C24.6 44.6 27.4 44 28.8 40.4C30.4 43.4 32.6 44.4 31.6 47.6Q28 48.8 25 47.6Z', '#ffe07a') +
    arch + shape('M15 46.4Q28 51.4 41 46.4L42.4 50Q28 55.4 13.6 50Z', tone(C.stone, 0.4)) +
    shape('M35 48.4C35 45.2 41.4 44.6 41.8 47.6Q41.6 50 38.4 50.2Q35.2 50.4 35 48.4Z', '#e0a050', THIN) + line('M37.4 46.6l.6 1.6M39.6 46.2l.6 1.6', C.cream, 1.1) +
    log(5.6, 56) + log(12.6, 57.6) + log(19.6, 58.6) + log(9.4, 51.4) + log(16.4, 52.8) +
    // Pá de pão.
    tube('M46 60L50.4 37', C.woodLight, 1.7) + shape('M47.4 37.4L48.8 28.4Q50 24.4 53 25Q56.6 25.8 56 30L54.4 38.6Z', C.woodLight) +
    shape('M46.6 20.6L48.4 14.6Q41.6 13.4 43 8.4Q44.6 4.4 48.8 5.6Q51.4 .8 56 2.6Q60.4 4 59.8 8.2Q64 10.6 61.8 14.4Q60.2 17 57.4 16.8L56.6 22.8Q51.6 23.4 46.6 20.6Z', C.white) +
    shape('M46.6 20.6L47.6 17.2Q52 19.6 57 19.4L56.6 22.8Q51.6 23.4 46.6 20.6Z', ROSE, 'stroke-width="1"') + flat('M59.4 9Q62.6 11 61.2 13.8Q59.6 16 56.8 16.2L56.4 18.6Q54.6 18.6 53.8 18.4Q58.6 14 59.4 9Z', SHADE, 0.16) + line('M49.4 14.4q1 -.4 1.4 -1.8M54 15.6q.4 -1 0 -2.4', tone(C.white, -0.3), 1.1)
  );
}

function minilight(): string {
  const boat = (x: number, y: number, color: string, flip = 1): string =>
    placed(shape('M0 -1V-10L6.6 -2Z', C.white, 'stroke-width="1.1"') + shape('M-5 -1H7.6Q6 4 1.4 4Q-3.6 4 -5 -1Z', color, 'stroke-width="1.1"'), x, y, 0.9 * flip, 0, 1.1);
  const band = (i: number): string => {
    const edge = (k: number): [number, number] => [22 + k * 0.92, 49.5 - k * 5.6];
    const [[a, y0], [c, y1]] = [edge(i), edge(i + 1)];
    return shape(`M${a.toFixed(1)} ${y0}L${c.toFixed(1)} ${y1}Q32 ${y1 + 2.4} ${(64 - c).toFixed(1)} ${y1}L${(64 - a).toFixed(1)} ${y0}Q32 ${y0 + 3} ${a.toFixed(1)} ${y0}Z`, i % 2 ? C.white : C.red, 'stroke-width="1.4"');
  };
  return (
    ground(C.grass, 51, 30.5, 11) + contactShadow(41, 56, 20, 5) +
    // Maquete redonda, com corda na borda.
    shape('M5 47V52.4C5 63 59 63 59 52.4V47Z', C.wood) + line('M5.4 51C8 60.4 56 60.4 58.6 51', INK, 4) + line('M5.4 51C8 60.4 56 60.4 58.6 51', C.rope, 2.2) + `<g stroke-dasharray=".8 3">${line('M5.4 51C8 60.4 56 60.4 58.6 51', C.wood, 2)}</g>` +
    oval(32, 47, 27, 9, '#3fb3c4') + dot(30, 46.6, 20, C.shallow, 6) + line('M9.6 47.6q2.4 -2 5 0M48.6 50q2.4 -2 5 0M37 53.6q2.4 -2 5 0', C.foam, 1.6) +
    ball(20, 45.6, 4.4, C.stone) + ball(44.4, 45.6, 4.6, tone(C.stoneDark, -0.1)) +
    // Fachos de luz.
    flat('M28 15L2 7.6V21.4L28 17.4Z', '#ffe58c', 0.92) + flat('M36 15L62 7.6V21.4L36 17.4Z', '#ffe58c', 0.92) + flat('M28 15.6L6 12V17.6L28 16.8ZM36 15.6L58 12V17.6L36 16.8Z', '#fffbe0') +
    [0, 1, 2, 3, 4].map(band).join('') + flat('M37.4 21.4L41.6 49.8Q38.6 50.8 35.4 51L34.2 23Z', SHADE, 0.24) +
    shape('M28.6 51V45.4Q28.6 42.2 31.6 42.2Q34.6 42.2 34.6 45.4V51.2Q31.6 51.6 28.6 51Z', C.teal, THIN) + dot(33.2, 47, 0.7, C.yellow) + shape('M29.8 35.6V31.4H33.8V35.6Z', '#ffd877', THIN) +
    // Lanterna.
    shape('M24.4 22L25.6 19.4H38.4L39.6 22Q32 25 24.4 22Z', C.iron) + shape('M27 19.6V12H37V19.6Q32 21 27 19.6Z', '#ffe9a0', THIN) + dot(32, 15.8, 3, '#fffdf0') + line('M30.4 12V20M33.8 12V20', INK, 0.9) + line('M24.6 18.6V22M39.4 18.6V22M24.6 18.6Q32 21.4 39.4 18.6', INK, 1.1) +
    shape('M24.8 12.6Q28.4 9.6 29.8 5.6H34.2Q35.6 9.6 39.2 12.6Q32 15 24.8 12.6Z', C.red) + flat('M26.8 12Q30 9 30.8 6.2H32Q31.2 10 29.6 12.8Z', tone(C.red, 0.4)) + ball(32, 4, 2, GOLD, THIN) +
    // Pedras, barcos e o rolo de corda.
    ball(23.4, 51, 3.8, tone(C.stone, 0.15)) + ball(39.6, 51.4, 3.6, C.stone) + boat(13.6, 50.6, C.blue) + boat(32.4, 56, C.yellow) + boat(52, 45, ROSE, 0.9) +
    [0, 1, 2].map((i) => oval(47.4, 52.4 - i * 2, 4.6 - i * 0.4, 2, i % 2 ? tone(C.rope, 0.3) : C.rope, THIN)).join('') + dot(47.4, 48.2, 1.8, C.wood, 0.7) +
    sparkle(9, 28, 4) + sparkle(55, 29, 3.4)
  );
}

function crateboat(): string {
  const v = view(8, 44);
  const [w, d] = [31, 15];
  const rows = [C.woodLight, C.cream, C.blue];
  // Tábuas do costado e da proa, que fecha em bico.
  const bow = (y: number): Point => v(w + 13, y, d / 2);
  const slats = rows.map((color, i) => {
    const [y0, y1] = [1 + i * 5.2, 5.4 + i * 5.2];
    return (
      shape(poly(v(w, y1, 0), bow(y1), bow(y0), v(w, y0, 0)), tone(color, -0.14), 'stroke-width="1.3"') +
      shape(front(v, 0, y0, w, y1 - y0), color, 'stroke-width="1.3"')
    );
  }).join('');
  const inside = rows.map((color, i) => shape(poly(v(0, 5.4 + i * 5.2, d), v(w, 5.4 + i * 5.2, d), bow(5.4 + i * 5.2), bow(1 + i * 5.2), v(w, 1 + i * 5.2, d), v(0, 1 + i * 5.2, d)), tone(color, -0.32), THIN)).join('');
  const wave = 'M3 49.4q3.6 -5.4 7.4 0q3.6 -5 7.4 .8q3.6 -4.6 7.4 1.4q3.6 -4.6 7.4 1.4q3.6 -4.6 7.4 1.4q3.6 -4.6 7.2 .4q4 -5.4 8 -1.4L57.4 57.6Q34 64 5.4 55.4Z';
  return (
    ground(C.grass, 50, 30.5, 11.2) + contactShadow(42, 55, 20, 5) + inside +
    shape(poly(v(0, 1), v(0, 15.8), v(0, 15.8, d), v(0, 1, d)), C.wood, THIN) +
    shape(poly(v(2, 13, 3), v(9, 13, 3), v(9, 13, d - 2), v(2, 13, d - 2)), ROSE, THIN) +
    // Mastro de vassoura e vela de lençol.
    tube('M27 48V11', C.woodLight, 2) +
    group(shape('M20.6 1.4L23 .2L24.8 1.2L27 0L29.2 1.2L31.2 .2L33.4 1.4L29.6 10H24.4Z', '#f2c65c') + line('M24 2.4L26 8.6M27 2V8.6M30.2 2.4L28 8.6', tone('#f2c65c', -0.35), 1) + shape('M24.4 9H29.6L29 12.4H25Z', C.red, THIN), 'transform="translate(0 1.6)"') +
    shape('M10 15.4Q28 19 47 14.6Q45 25 47.6 35.6Q28 41.6 10.8 36.4Q13.4 26 10 15.4Z', C.white) + flat('M39 16.4L46.6 15Q44.8 25 47 35Q42.6 36.6 38 37.4Q40.4 26 39 16.4Z', SHADE, 0.13) +
    line('M12.2 31.6Q28 36 46.4 31.2M11.8 34Q28 38.6 46.8 33.4', '#8cc0e4', 1.5) + line('M8.6 14.8Q28 18.2 48.6 13.8', INK, 3.4) + line('M8.6 14.8Q28 18.2 48.6 13.8', C.wood, 1.4) +
    star(28, 26, 7.6, GOLD) + shape('M39.6 27.6l4 -.8l.6 4l-4 .8Z', C.pink, 'stroke-width="1"') +
    slats + line(`M${xy(bow(0))}L${xy(bow(18))}`, INK, 3.8) + line(`M${xy(bow(0))}L${xy(bow(18))}`, C.wood, 1.8) + tube(`M${xy(v(0, 0))}L${xy(v(0, 17))}M${xy(v(w, 0))}L${xy(v(w, 17))}`, C.wood, 1.8, 2.2) +
    // Luneta.
    group(shape('M-7 -1.5H0V1.5H-7Z', C.wood, THIN) + shape('M0 -2.1H6V2.1H0Z', C.roofDark, THIN) + shape('M6 -2.8H10V2.8H6Z', GOLD, THIN) + shape('M-1 -2.2H1V2.2H-1Z', GOLD, 'stroke-width="1"'), 'transform="translate(47 34.5) rotate(-24)"') +
    // Mapa do tesouro.
    group(shape('M10.6 37.4L25.4 41.4L24.8 53.6L10 49.4Z', '#fdeec4', 'stroke-width="1.4"') + flat('M17.6 42.6Q22.4 40.8 23.4 44.4Q23.8 48.4 20 48.4Q16 47 17.6 42.6Z', C.leafLight) + line('M18.4 43.4L22.6 47.4M22.4 43.6L18.6 47.2', C.red, 2) + line('M12.4 41.2l2 2M14.4 41.4l-2 1.8', C.blue, 1.2) + `<g stroke-dasharray="1.2 2">${line('M12.8 45.4Q13.6 49 17.6 49.4', C.woodDark, 1.1)}</g>`, 'transform="translate(0 -3)"') +
    shape(wave, C.shallow) + line('M7 53q3 -2.6 6 .4M22 56q3 -2.6 6 .4M38 57q3 -2.6 6 .2', C.foam, 1.6)
  );
}

function windowbench(): string {
  const v = view(11, 42);
  const [mint, faded] = ['#9ad0bf', '#7fb2cf'];
  const w = 40;
  const shutter = (p: Point, q: Point, h: number, dark: number): string => {
    const at = (t: number, y: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - y];
    const slat = (y: number): string => `M${xy(at(0.2, y))}L${xy(at(0.8, y))}`;
    return shape(poly(at(0, 0), at(0, h), at(1, h), at(1, 0)), tone(C.teal, dark)) + line([3, 5.4, 8, 10.6, 13].map(slat).join(''), tone(C.teal, 0.42 + dark), 1.5);
  };
  const key = (x: number, y: number, s: number, color: string): string =>
    placed(line('M0 -7V-4', INK, 1) + `<circle cx="0" cy="-1.6" r="2.7" fill="none" stroke="${INK}" stroke-width="3.4"/><circle cx="0" cy="-1.6" r="2.7" fill="none" stroke="${color}" stroke-width="1.6"/>` + line('M0 1.4V9.4M0 9H2.8M0 6.4H2.4', INK, 3.4) + line('M0 1.4V9.4M0 9H2.8M0 6.4H2.4', color, 1.7), x, y, s);
  const plank = (z: number, color: string): string => box(v, [-2, 9, z], [w + 2, 2.4, 4.2], color, THIN) + dot(...v(2, 11.6, z + 2), 0.7, INK) + dot(...v(w - 4, 11.6, z + 2), 0.7, INK);
  return (
    ground(C.grass, 49, 30.5, 11.5) + castShadow(v, w - 2, 12, 6) +
    // Moldura da janela, aberta para o céu.
    [2, 34].map((x) => box(v, [x, 0, 12], [3, 32, 2], C.white, 'stroke-width="1.4"')).join('') +
    box(v, [4, 12, 12.5], [31, 3.4, 1.2], faded, THIN) +
    box(v, [0, 16, 10.5], [38, 2, 4.4], C.white, 'stroke-width="1.4"') +
    box(v, [0, 32, 11.4], [38, 2.6, 3], C.white, 'stroke-width="1.4"') + box(v, [-2, 34.6, 10.4], [42, 2, 5], C.red, 'stroke-width="1.4"') +
    key(28.2, 13.6, 0.76, GOLD) + key(33.8, 15.2, 0.76, '#b87a4a') + key(39.4, 16.8, 0.76, '#9aa3aa') + key(45, 18.4, 0.76, GOLD) +
    shutter([19.6, 22], [7, 26], 16, 0) + shutter([54, 31.4], [62.6, 33.4], 16, -0.12) +
    [3, w - 8].map((x) => box(v, [x, 0, 1], [4, 9, 9], C.wood, 'stroke-width="1.4"')).join('') +
    plank(8, faded) + plank(4, C.cream) + plank(0, mint) +
    // Almofada, martelo e florzinhas no parapeito.
    shape('M14.6 32.4Q13.6 24.6 15.4 23.6L24.4 26Q26 28 24.6 35Q19 35.6 14.6 32.4Z', C.yellow, 'stroke-width="1.4"') + line('M18.4 24.8Q17.4 29 18.4 34M21.6 25.6Q21 30 21.8 35', C.cream, 1.3) +
    line('M36 38.4L45.6 36.6', INK, 3.4) + line('M36 38.4L45.6 36.6', C.wood, 1.6) + shape('M44 33.4L47.2 32.8L48.6 39.2L45.4 39.8Z', C.iron, THIN) +
    dot(23, 21.4, 2.2, C.leaf) + bloom(21.8, 19, 2.6, C.pink) + bloom(25, 20.6, 2.3, C.white)
  );
}

function shadetree(): string {
  const lobe = (x: number, y: number, rx: number, ry: number, color: string): string =>
    oval(x, y, rx, ry, tone(color, -0.2)) + dot(x - rx * 0.1, y - ry * 0.12, rx * 0.84, color, ry * 0.8) + dot(x - rx * 0.34, y - ry * 0.4, rx * 0.4, tone(color, 0.32), ry * 0.32);
  const butterfly = (x: number, y: number, color: string, turn: number): string =>
    group(shape('M0 0C-1.6 -4.6 -6.4 -4.4 -5.6 -1C-5.2 .6 -2.4 1 0 0C-3 1.4 -3.6 4.2 -1.8 4.2C-.6 4.2 0 2 0 0C1.6 -4.6 6.4 -4.4 5.6 -1C5.2 .6 2.4 1 0 0C3 1.4 3.6 4.2 1.8 4.2C.6 4.2 0 2 0 0Z', color, 'stroke-width="1"') + line('M0 -1.6V2.8', INK, 1.4), `transform="translate(${x} ${y}) rotate(${turn})"`);
  return (
    ground(C.grass, 51.5, 30.5, 10.5) + dot(36, 53, 22, SHADE, 6.4, 0.2) +
    oval(30, 53, 13, 4.6, '#8a5a3c', 'stroke-width="1.3"') +
    shape('M25 54Q28.4 49 27.8 41Q26 35 17 30L20 27Q27 30 30 34L31 25H34.6L34.8 34.4Q38 31 44 27L47 30Q38.4 35 36.4 41Q36 49 39.4 54Q32 56.4 25 54Z', '#9a6845') + flat('M34.6 40Q34.4 48 37.6 54.2Q35.4 55 33 55.2Q34 47 33 36Z', SHADE, 0.24) +
    shape('M27.6 43.4Q32 45.4 36.4 43.2V46Q32 48 27.8 46.2Z', ROSE, THIN) + shape('M31.6 45l-4.4 3.6l.6 -5ZM32 45l4.6 3.4l-.8 -4.8Z', ROSE, 'stroke-width="1"') +
    // Copa larga.
    lobe(52, 23, 9.6, 8, tone(C.leaf, -0.1)) + lobe(11.4, 23.4, 9.4, 8, C.leaf) + lobe(43, 25, 11, 8.4, C.leaf) + lobe(21, 25.6, 11.4, 8.6, C.leaf) + lobe(32, 14, 18.4, 11.8, C.leafLight) +
    [[20, 13, C.white], [29, 6.8, C.pink], [40, 9.4, C.white], [33.6, 16.6, C.pink], [46.4, 17.4, C.pink], [25, 21.4, C.white], [40.6, 23.6, C.white], [13.4, 26.6, C.pink], [51.6, 26, C.white], [32, 27.4, C.pink]].map(([x, y, color]) => bloom(x as number, y as number, 3.2, color as string)).join('') +
    // Regador.
    line('M10.4 47C8 41.4 18.4 40.4 18.6 47', INK, 3.4) + line('M10.4 47C8 41.4 18.4 40.4 18.6 47', GOLD, 1.5) +
    shape('M10.6 52L4.8 46.6L6.4 45L11.4 48.6Z', C.teal, 'stroke-width="1.3"') + shape('M2.4 46.6L6.2 42.8L7.6 45.4L5 47.8Z', GOLD, THIN) +
    shape('M9.8 47H19.4L20.4 57Q14.8 59.4 9 57Z', C.teal, 'stroke-width="1.4"') + flat('M17 47.6H18.8L19.8 56.6Q18 57.4 16.4 57.6Z', SHADE, 0.25) + line('M11.4 49L11 55.4', tone(C.teal, 0.45), 1.5) +
    // Banquinho com o envelope.
    tube('M44.6 51.4L43 59.4M56 51.4L57.6 59M50.4 53V61', C.wood, 1.6, 2) + shape('M42.4 48.6V51C42.4 54.4 58.4 54.4 58.4 51V48.6Z', tone(C.woodLight, -0.2), 'stroke-width="1.4"') + oval(50.4, 48.6, 8, 3.2, C.woodLight, 'stroke-width="1.4"') +
    shape('M45.6 47.6L53 45.4L56 48.8L48.4 51Z', '#fdf0cf', THIN) + line('M45.6 47.6L51.4 48.4L53 45.4', INK, 0.9) + dot(51.2, 48.2, 1.3, C.red) +
    butterfly(57.6, 38.6, '#ff9a35', 16) + butterfly(5.6, 11, '#8fb8f0', -18)
  );
}

function porchset(): string {
  const v = view(6, 45);
  const [w, d] = [45, 17];
  const thin = 'stroke-width="1.4"';
  const suitcase = (at: readonly [number, number, number], size: readonly [number, number, number], color: string, trim: string): string => {
    const [x, y, z] = at;
    const [sw, h] = size;
    const strap = (dx: number): string => flat(front(v, x + dx, y, 1.8, h, z), trim) + flat(poly(v(x + dx, y + h, z), v(x + dx + 1.8, y + h, z), v(x + dx + 1.8, y + h, z + size[2]), v(x + dx, y + h, z + size[2])), tone(trim, 0.2)) + flat(front(v, x + dx - 0.2, y + h * 0.42, 2.2, 1.8, z), GOLD);
    const [hx, hy] = v(x + sw / 2, y + h * 0.5, z);
    return box(v, at, size, color, thin) + strap(sw * 0.16) + strap(sw * 0.76) + line(`M${xy([hx - 2.4, hy - 0.8])}q2.2 4 5 1.4`, INK, 1.6);
  };
  // Pano da cadeira: encosto alto atrás, assento baixo na frente.
  const sling = (t: number, u: number): Point => {
    const x = 31 + u * 11;
    const profile: readonly Point[] = [[28, 15], [17.6, 11], [9.6, 6], [9, 1], [11.4, -2.4]];
    const k = Math.min(3, Math.floor(t * 4));
    const [p, q] = [profile[k]!, profile[k + 1]!];
    const f = t * 4 - k;
    return v(x, p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f);
  };
  const steps = [0, 0.25, 0.5, 0.75, 1];
  const strip = (i: number): string => poly(...steps.map((t) => sling(t, i / 5)), ...[...steps].reverse().map((t) => sling(t, (i + 1) / 5)));
  const rail = (x: number): string => tube(`M${xy(v(x, 29, 15.4))}L${xy(v(x, 2, -1))}M${xy(v(x, 2, 12))}L${xy(v(x, 11.6, -2.6))}`, C.woodLight, 1.4, 2);
  const [gx, gy] = v(36.4, 29, 15);
  return (
    ground(C.grass, 49.5, 31, 11.8) + castShadow(v, w, d, 5) +
    box(v, [0, -2, 0], [w, 4, d], C.woodLight) + line([1, 2, 3].map((i) => `M${xy(v(0, 2, (i * d) / 4))}L${xy(v(w, 2, (i * d) / 4))}`).join(''), tone(C.woodLight, -0.32), 1) +
    // Caixa de correio.
    tube(`M${xy(v(23.6, 2, 14))}L${xy(v(23.6, 22, 14))}`, C.wood, 1.6, 2) + shape('M32.6 22.4V17Q32.6 13.8 35.6 13.8L41.4 15Q43.4 15.8 43.4 18.8V25Z', tone(C.red, -0.2), thin) + shape('M31 24V18.4Q31 15.2 34 15.6Q37.2 16 37.2 19.6V25.6Z', C.red, thin) + flat('M32.6 20.6l3 .6v1.6l-3 -.6Z', C.white) + tube('M42 17V10.6', C.white, 0.9, 1.6) + shape('M42 9.8l4 .8v2.8l-4 -.8Z', C.yellow, 'stroke-width="1"') +
    suitcase([2, 2, 3], [20, 7.4, 10], '#b8693f', '#7a4632') + suitcase([4, 9.4, 4.4], [15.4, 6.2, 7.6], C.teal, C.cream) +
    // Plantinha e caneca em cima das malas.
    [[-46, C.leaf], [-20, C.leafLight], [8, C.leaf], [34, C.leafLight]].map(([turn, color]) => group(shape('M0 0C-3 -3.4 -2.4 -8.4 0 -10.6C2.4 -8.4 3 -3.4 0 0Z', color as string, THIN), `transform="translate(15 24.4) rotate(${turn})"`)).join('') +
    shape('M11.4 23.4H18.6L17.4 29Q15 30 12.6 29Z', C.cream, thin) +
    line('M27.6 27.2q3 .2 2.6 2.6q-.4 1.8 -2.8 1.4', INK, 1.5) + shape('M21.8 25.6H27.8V31.4Q24.8 33 21.8 31.4Z', C.red, thin) + dot(24.8, 26, 2.3, '#5a3523', 0.8) +
    line('M27.4 40.6q3.4 2 2 5q-1.4 3 2 4', INK, 1.7) +
    // Cadeira de praia.
    rail(43) + [0, 1, 2, 3, 4].map((i) => shape(strip(i), i % 2 ? C.cream : C.blue, 'stroke-width="1"')).join('') + rail(31) +
    tube(`M${xy(v(30, 29, 15.4))}L${xy(v(44, 29, 15.4))}M${xy(v(30, 11.6, -2.6))}L${xy(v(44, 11.6, -2.6))}`, C.woodLight, 1.6, 2) +
    // A gaivota de toda manhã.
    placed(
      line('M-1 4V8M2 4V8', '#e8933a', 1.4) + shape('M9 -1.6L15.4 -3.4L10.4 2.2Z', C.iron, THIN) + shape('M-7.4 -7.4C-6 -3 -2 -5.4 3 -4.4C8 -3.4 11 -1.4 10.6 .4C8 4.6 -1 6.4 -4.6 2.6C-7 .4 -8.6 -2.4 -8.8 -5Z', C.white, thin) +
        shape('M-1.4 -2.6C3 -4 8.4 -2.4 11.4 .4C7 3 .4 3 -1.4 -2.6Z', '#aab8c4', THIN) + ball(-7, -7.6, 3.6, C.white, thin) + shape('M-9.8 -7.8L-14.4 -6L-9.8 -5.6Z', '#ff9a35', THIN) + dot(-8, -8.4, 0.9, INK),
      gx + 0.4, gy - 6.6, 0.8, 0, 1.4,
    )
  );
}

/** Lembranças dos moradores. */
export const KEEPSAKE_DRAWINGS = {
  fairstall: fairstall(),
  clayoven: clayoven(),
  minilight: minilight(),
  crateboat: crateboat(),
  windowbench: windowbench(),
  shadetree: shadetree(),
  porchset: porchset(),
};
