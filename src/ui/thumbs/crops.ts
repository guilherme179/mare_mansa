import type { CropId } from '../../data/crops';
import { C, INK, SHADE, ball, contactShadow, dot, flat, group, line, oval, placed, poly, shape, sparkle, thumb, tone, tube, xy } from './draw';
import { HERB, limeSlice, sprig, tomato } from './food';
import { box, view } from './house';

const LIME = '#8cc63f';
const ROOT = '#a4683f';
const HUSK = '#8a5a38';

/** Raiz de mandioca deitada, com a ponta fina para a direita. */
const cassava = (x: number, y: number, rotate: number): string =>
  placed(
    shape('M-21 -5C-12 -9.5 6 -8 14 -4C19 -2 23 0 25 3C18 5 10 7 0 7.5C-9 8 -17 8 -21 6Z', ROOT) +
      flat('M-19 5.5C-6 3.5 10 5 23 2.8C12 8 -8 8.5 -19 5.5Z', SHADE, 0.28) +
      line('M-12 -5.5q-2 3 0 6M-2 -6q-2 3.5 0 7M8 -4.5q-1.5 3 0 5.5', tone(ROOT, -0.35), 1.3) +
      flat('M-15 -5.5C-8 -7.5 2 -7 9 -4.8C2 -5 -8 -5 -15 -5.5Z', tone(ROOT, 0.45)) +
      oval(-20.5, 0.5, 2.6, 5.4, C.woodDark, 'stroke-width="1.4"'),
    x, y, 1, rotate,
  );
/** A raiz da frente vem partida, para mostrar o branco de dentro. */
const CUT_ROOT =
  shape('M17 36C30 34 46 38 58 45C61 47 61 50 57 51C45 54 31 58 19 57Z', ROOT) +
  flat('M20 56C34 54 48 52 59 48C60 50 58 51 56 51.2C44 54.5 31 57.5 20 56Z', SHADE, 0.28) + flat('M24 37C35 36.5 45 40 54 44.5C44 41.5 34 39.5 24 40Z', tone(ROOT, 0.45)) +
  line('M35 39q-2.5 4 0 8M46 42q-2 3 0 6', tone(ROOT, -0.35), 1.3) +
  oval(17, 46.5, 9, 10.8, ROOT, 'transform="rotate(-6 17 46.5)"') + dot(17, 46.5, 7.4, '#eba79c', 9.2) + dot(17, 46.5, 6, '#fffaf0', 7.8) + line('M17 44.5v4', '#d9c9a8', 1.6);

const PRODUCE: Record<CropId, string> = {
  tomate: contactShadow(34, 53, 27, 6) + tomato(44, 24, 1.05) + tomato(17, 34, 1.05) + tomato(39, 42, 1.4),
  coentro:
    contactShadow(33, 57, 15, 3) +
    ['M20 60L30 42L18 26', 'M27 61L31 42L26 20', 'M34 61.5L32 42L34 18', 'M40 60.5L33 42L42 21', 'M46 58L34 42L48 28'].map((d) => tube(d, C.leafLight, 2.2, 2.2)).join('') +
    sprig(48, 32, 1.15, 50) + sprig(16, 31, 1.15, -50) + sprig(21, 20, 1.2, -26) + sprig(44, 20, 1.2, 26) + sprig(32, 16, 1.25) +
    sprig(40, 32, 1.1, 24, C.leaf) + sprig(24.5, 32, 1.1, -24, C.leaf) + sprig(32, 27, 1.25, 0, C.leafLight) +
    shape('M25.5 39Q32 42 38.5 39L39 45Q32 48 25 45Z', C.rope) + line('M26 42Q32 45 38 42', tone(C.rope, -0.35), 1.1),
  mandioca: contactShadow(34, 53, 27, 6) + cassava(36, 19, -14) + cassava(34, 32, 5) + CUT_ROOT,
  limao:
    contactShadow(34, 52, 26, 6) +
    placed(
      shape('M-19 1C-16 -11 -6 -15 4 -14C13 -13 17 -7 20 -4L23 -2L20 2C17 9 11 14 2 14C-8 14 -16 9 -19 1Z', LIME) +
        flat('M18 0C15 9 8 13 -3 12.5C8 9 13 2 13 -7Z', SHADE, 0.24) + flat('M-13 -1C-11 -8 -5 -11 2 -11C-4 -8 -9 -5 -13 -1Z', '#e2f3a4') +
        dot(6, -5, 0.9, tone(LIME, -0.3)) + dot(1, 2, 0.9, tone(LIME, -0.3)) + dot(-7, 4, 0.9, tone(LIME, -0.3)),
      25, 27, 1, -16,
    ) +
    shape('M9 24C1 21 1 13 5 9C12 11 15 17 12 24Z', C.leaf) + line('M7 13L10 21', tone(C.leaf, -0.35), 1.1) +
    limeSlice(43, 41, 16.5),
  coco:
    contactShadow(35, 54, 26, 6) +
    ball(23, 27, 18, HUSK) + flat('M38 18C44 32 32 47 15 42.5C29 41 38 32 38 18Z', SHADE, 0.26) +
    line('M9 24q3 -9 10 -12M10 32q4 -14 16 -18M14 38q3 -9 9 -14M30 13q5 3 7 9', tone(HUSK, 0.38), 1.4) +
    dot(15, 18, 1.9, INK) + dot(22, 16, 1.9, INK) + dot(19.5, 22, 1.9, INK) +
    shape('M23 41C24 57 34 61 42 61C51 61 60 55 61 41Z', HUSK) + flat('M61 42C60 55 51 61 42 60.5C50 57 54 50 54 42Z', SHADE, 0.28) +
    line('M27 50l3 5M35 53l1.5 5M44 54l-1 5M52 51l-3 5', tone(HUSK, 0.35), 1.3) +
    oval(42, 41, 19, 10.5, tone(HUSK, 0.25)) + oval(42, 41, 16.6, 8.8, '#fffdf5', 'stroke="#d9cdb8" stroke-width="1.2"') +
    dot(42, 42, 11, '#dfeef0', 5.4) + dot(38.5, 41, 4.5, '#ffffff', 1.7),
};

/** O que se colhe de cada planta. */
export const cropIcon = (id: CropId): string => thumb(PRODUCE[id]);

// Canteiro: quadrado de terra com borda de tábua, na mesma vista dos prédios.
const v = view(2, 50.5);
const [SIDE, DEPTH, TOP] = [36, 38, 4];
const at = (x: number, z: number): readonly [number, number] => v(x, TOP, z);
const quad = (inset: number): string =>
  poly(at(inset, inset), at(SIDE - inset, inset), at(SIDE - inset, DEPTH - inset), at(inset, DEPTH - inset));
const rows = (z: readonly number[], shift = 0): string => z.map((r) => `M${xy(at(4.5, r + shift))}L${xy(at(SIDE - 4.5, r + shift))}`).join('');

const SOIL = '#8a5638';
const BED =
  box(v, [0, 0, 0], [SIDE, TOP, DEPTH], C.woodLight) +
  shape(quad(2.6), SOIL, 'stroke-width="1.3"') +
  line(rows([8, 19, 30]), tone(SOIL, -0.42), 2.6) +
  line(rows([8, 19, 30], 3), tone(SOIL, 0.22), 2);

/** Repete a planta nas covas, de trás para a frente. */
const FOUR = [[9, 28], [27, 28], [9, 10], [27, 10]] as const;
const TWO = [[8, 10], [27, 28]] as const;
const planted = (spots: readonly (readonly [number, number])[], plant: string): string =>
  spots.map(([x, z]) => {
    const [px, py] = at(x, z);
    return dot(px + 2, py + 0.5, 6, SHADE, 2, 0.3) + placed(plant, px, py);
  }).join('');

const SPROUT =
  line('M0 0V-7', INK, 4) + line('M0 0V-7', C.leafLight, 2) +
  shape('M0 -6C-1 -11 -5 -12.5 -9 -11.5C-8.5 -7.5 -5 -5 0 -6Z', C.leafLight, 'stroke-width="1.3"') +
  shape('M0 -6C1 -12 5 -14 9 -13C8.5 -8.5 5 -5.5 0 -6Z', C.leaf, 'stroke-width="1.3"');

/** Moita arredondada, com luz em cima e à esquerda. */
const bush = (scale: number, color: string, y = 0): string =>
  placed(
    shape('M-9 -4C-14 -6 -13 -12 -9 -13C-11 -19 -5 -23 -1 -20C4 -24 10 -20 9 -14C14 -12 13 -5 8 -4C5 0 -5 0 -9 -4Z', color) +
      flat('M-9 -11C-8 -17 -5 -19 -1 -17C2 -20 5 -19 6 -17C1 -16 -4 -14 -9 -11Z', tone(color, 0.42)) +
      flat('M11 -11C13 -7 10 -4 7 -4.5C4 -1 -4 -1 -7 -4C2 -3 9 -5 11 -11Z', SHADE, 0.2),
    0, y, scale,
  );

const stake = (h: number): string => tube(`M0 0V${-h}`, C.wood, 1.8, 2);
const berry = (x: number, y: number, r: number, color: string): string => ball(x, y, r, color, 'stroke-width="1.2"') + dot(x - r * 0.3, y - r * 0.35, r * 0.3, '#fff4cf');

/** Folha de mandioca: dedos abertos em leque. */
const palmate = (x: number, y: number, scale: number, rotate: number, color: string): string =>
  placed(shape('M0 0L-9 3Q-7 -1 -3 -2Q-9 -4 -10 -8Q-4 -7 -2 -4Q-3 -10 0 -13Q3 -10 2 -4Q4 -7 10 -8Q9 -4 3 -2Q7 -1 9 3Z', color), x, y, scale, rotate, 1.2);
const shrub = (h: number, s: number): string =>
  tube(`M0 0V${-h * 0.4}L${-h * 0.3} ${-h}M0 ${-h * 0.4}L${h * 0.35} ${-h * 0.9}`, C.wood, 2, 2.2) +
  palmate(-h * 0.35, -h * 0.72, s, -88, C.leaf) + palmate(h * 0.42, -h * 0.66, s, 84, C.leaf) + palmate(0, -h * 0.85, s, 0, C.leaf) +
  palmate(-h * 0.3, -h, s, -28, C.leafLight) + palmate(h * 0.35, -h * 0.92, s, 30, C.leafLight);
/** Ponta de raiz para fora da terra. */
const tuber = (scale: string, rotate: number): string =>
  `<g transform="rotate(${rotate}) scale(${scale})">${shape('M0 -3.5C-6 -6 -14 -4 -17 0C-18.5 3 -15 4.5 -11 4C-6 3.5 -2 3 0 2Z', '#c98a5c', 'stroke-width="1.4"')}${line('M-6 -4q-1.5 3 0 5M-11 -3.5q-1.5 3 0 5', ROOT, 1.2)}</g>`;

const FROND = 'M0 0C3 -9 14 -12 21 -2C22 0 22 2 21 4C19 1 17 0 15.5 0L15 3.5C13 0 11 -.8 9.5 -1L8.5 3C7 0 4 -.5 0 0Z';
const palm = (x: number, y: number, scale: number): string =>
  placed(
    [['1 .9', -34], ['-1 .9', 34], ['1 1', 14], ['-1 1', -14], ['1 .8', -78], ['-1 .8', 62]].map(([s, r], i) =>
      `<path d="${FROND}" fill="${i % 2 ? C.leafLight : C.leaf}" transform="rotate(${r}) scale(${s})"/>`).join(''),
    x, y, scale,
  );

const [CX, CY] = at(SIDE / 2, DEPTH / 2);
const middle = (plant: string, shadow = 10): string => dot(CX + 3, CY + 1, shadow, SHADE, shadow * 0.32, 0.3) + placed(plant, CX, CY);

const GROWING: Record<CropId, string> = {
  tomate: planted(TWO, stake(24) + bush(0.85, C.leaf, -2) + dot(-4, -9, 1.8, C.yellow) + dot(4, -12, 1.8, C.yellow)),
  coentro: planted(FOUR, sprig(-4, -5, 0.7, -30, HERB, false) + sprig(4, -5, 0.7, 30, HERB, false) + sprig(0, -8, 0.8, 0, C.leaf)),
  mandioca: middle(shrub(17, 0.85)),
  limao: middle(tube('M0 0V-12', C.wood, 2.4) + bush(0.95, C.leaf, -7)),
  coco: middle(tube('M0 0Q-1 -4 0 -9', C.woodLight, 3.6) + palm(0, -9, 0.95)),
};

const RIPE: Record<CropId, string> = {
  tomate: planted(TWO, stake(32) + bush(1.15, C.leaf, -3) + berry(-7, -10, 4.2, C.red) + berry(5, -8, 4.4, C.red) + berry(1, -18.5, 4, C.red)),
  coentro: planted(FOUR, sprig(-7, -6, 0.95, -48, HERB, false) + sprig(7, -6, 0.95, 48, HERB, false) + sprig(-3.5, -12, 1, -14, C.leafLight) + sprig(4, -12, 1, 18, C.leafLight)),
  mandioca: middle(shrub(29, 1.1) + tuber('1', 2) + tuber('-1 1', 4) + tuber('.75', -52), 14),
  limao: middle(
    tube('M0 0V-14', C.wood, 3.2) + bush(1.55, C.leaf, -6) +
      [[-11, -20], [-2, -13], [9, -18], [1, -27], [-8, -30], [10, -29]].map(([x, y]) => berry(x!, y!, 3.7, '#cfe35a')).join(''), 14),
  coco: middle(
    tube('M0 0Q-5 -11 1 -22', C.woodLight, 4) + line('M-3.4 -6l3.6 .6M-4 -11l3.8 .2M-3 -16l3.8 -.4', C.woodDark, 1.2) +
      palm(1, -22, 0.96) + berry(-4, -19, 4, HUSK) + berry(6, -19, 4, HUSK) + berry(1, -16, 4.2, HUSK), 8),
};

/** Canteiro da horta. `null` é a terra vazia; 1 ou mais, pronto para colher. */
export function plotIcon(id: CropId | null, progress: number): string {
  if (!id) return thumb(BED);
  if (progress >= 1) return thumb(BED + RIPE[id] + sparkle(57, 9, 6, '#ffd45e') + sparkle(5, 13, 4, '#ffd45e'));
  return thumb(BED + (progress < 0.33 ? planted(FOUR, SPROUT) : GROWING[id]));
}

const tuft = (x: number, y: number): string => shape(`M${x} ${y}L${x - 4} ${y - 5}L${x - 1} ${y - 3}L${x} ${y - 8}L${x + 1.5} ${y - 3}L${x + 5} ${y - 5}L${x + 3} ${y}Z`, C.leafLight, 'stroke-width="1.1"');

/** Terreno que ainda não foi comprado: grama com uma estaca. */
export const LOCKED_PLOT = thumb(
  box(v, [0, 0, 0], [SIDE, TOP, DEPTH], C.grass) +
    group(tuft(14, 47) + tuft(46, 41) + tuft(31, 38) + tuft(38, 53), `stroke="${tone(C.grassDark, -0.4)}"`) +
    dot(35, 46, 8, SHADE, 2.2, 0.28) +
    shape('M28 45V21L32 15L36 21V45Q32 47.5 28 45Z', C.woodLight) + flat('M33 16.5L35.3 21V44.8L33 45.8Z', SHADE, 0.26) + line('M30.5 24v5M31 34v6', tone(C.woodLight, -0.35), 1.1) +
    shape('M27 27Q32 29.5 37 27V32Q32 34.5 27 32Z', C.red, 'stroke-width="1.4"'),
);
