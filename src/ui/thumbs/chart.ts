import type { RegionId } from '../../data/fish';
import { C, INK, SHADE, ball, dot, flat, line, oval, placed, shape, tone, tube } from './draw';
import { bush, palm } from './decorationsExtra';

/** Onde cada mar fica na carta, em um quadro de 400 × 400 com a ilha no meio. */
export const CHART: Record<RegionId, { x: number; y: number }> = {
  'costa-rasa': { x: 200, y: 300 },
  recife: { x: 72, y: 232 },
  'aguas-profundas': { x: 86, y: 78 },
  'mar-aberto': { x: 306, y: 74 },
  'ilha-tropical': { x: 330, y: 236 },
};

/** A parte da carta que aparece no painel: sem as sobras de água em cima e embaixo. */
export const CHART_WINDOW = { top: 14, height: 344 };

/** Rota do cais até cada mar, contornando a ilha. */
const ROUTES: Record<RegionId, string> = {
  'costa-rasa': 'M200 256L200 288',
  recife: 'M200 268C166 316 118 296 80 250',
  'aguas-profundas': 'M200 268C170 320 126 268 124 206C122 160 108 126 94 98',
  'mar-aberto': 'M200 268C232 320 272 268 276 206C278 160 288 126 300 96',
  'ilha-tropical': 'M200 268C234 316 284 300 322 254',
};
export const routeOf = (id: RegionId): string => ROUTES[id];

const ripple = (x: number, y: number, w = 9, opacity = 0.75): string => line(`M${x} ${y}q${w / 2} ${-w * 0.42} ${w} 0t${w} 0`, C.foam, 1.8, opacity);

/** A ilha da vila vista do alto, com o farol e o cais. */
function island(): string {
  const land = 'M134 176C130 148 158 128 192 130C226 124 268 134 270 168C274 200 246 218 208 218C172 222 138 206 134 176Z';
  const roof = (x: number, y: number, color: string, s = 1): string =>
    placed(shape('M-8 0V8H8V0Z', C.plaster) + shape('M-11 1L0 -9L11 1Z', color) + flat('M0 -8L10 .6H3Z', SHADE, 0.18) + shape('M-2.4 8V3H2.4V8Z', C.woodDark, 'stroke-width="1"'), x, y, s, 0, 1.5);
  return (
    `<g transform="translate(0 6)" stroke="none">${flat(land, C.deep, 0.28)}</g>` +
    line(land, C.foam, 15, 0.55) + shape(land, C.sand, `stroke="${tone(C.sand, -0.3)}" stroke-width="2"`) +
    flat('M144 172C142 150 166 136 194 138C226 132 260 142 262 168C262 190 240 204 208 204C174 208 146 196 144 172Z', C.grass) +
    flat('M150 166C154 146 180 142 200 143C176 148 164 158 160 176C154 176 149 172 150 166Z', tone(C.grass, 0.3), 0.8) +
    line('M204 206C200 190 214 182 206 168C200 158 180 160 170 168M206 168C220 160 236 164 246 172', C.path, 5) +
    bush(160, 156, 9, 6, 10, C.leaf) + bush(226, 148, 9, 6, 10, C.leaf) + bush(182, 150, 8, 5, 9, C.pine) + bush(250, 184, 7, 5, 8, C.leaf) +
    roof(178, 176, C.roof) + roof(222, 172, C.blue, 0.95) + roof(204, 152, C.teal, 0.9) + roof(238, 190, C.yellow, 0.85) + roof(160, 190, C.red, 0.8) +
    // Cais.
    tube('M204 212V246', C.woodLight, 6, 2.4) + tube('M194 246H214', C.woodLight, 6, 2.4) + line('M201 218H207M201 225H207M201 232H207M201 239H207', tone(C.woodLight, -0.36), 1.1) +
    // Farol.
    placed(ball(0, 4, 8, C.stone) + shape('M-4 2L-2.8 -17H2.8L4 2Z', C.white) + flat('M-3.6 -4L-3.2 -10H3.2L3.6 -4Z', C.red) + shape('M-3.6 -22H3.6V-17H-3.6Z', '#ffe9a0', 'stroke-width="1.1"') + shape('M-4.8 -22L0 -27L4.8 -22Z', C.roofDark, 'stroke-width="1.1"'), 262, 218, 1, 0, 1.5)
  );
}

const compass = (x: number, y: number): string =>
  placed(
    ball(0, 0, 17, C.cream, `stroke="${C.wood}" stroke-width="2.4"`) + shape('M0 -14L3.4 0H-3.4Z', C.red, 'stroke-width="1"') + shape('M0 14L3.4 0H-3.4Z', C.white, 'stroke-width="1"') +
      line('M-13 0H-9M13 0H9M-9.4 -9.4L-7.6 -7.6M9.4 9.4L7.6 7.6M9.4 -9.4L7.6 -7.6M-9.4 9.4L-7.6 7.6', C.wood, 1.6) + dot(0, 0, 2, INK),
    x, y, 1, 12,
  );

/** O fundo da carta: mar, manchas de profundidade, a ilha e as rotas. */
export function chartArt(): string {
  const deep = tone(C.deep, 0.12);
  return `<g stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${
    flat('M-400 -400H800V800H-400Z', deep) +
    // Cada mar tem a própria cor de água.
    flat('M-400 -400H190C206 -40 176 20 184 66C190 122 126 138 84 150C30 164 -60 140 -400 170Z', '#154a72', 0.85) +
    flat('M-400 -400H150C160 -40 140 30 134 62C128 108 80 116 40 114C-30 110 -100 90 -400 120Z', '#0f355a', 0.6) +
    flat('M-20 206C20 180 90 176 120 206C142 232 128 284 90 296C40 310 -30 290 -40 260C-44 236 -36 218 -20 206Z', '#4fcfc4', 0.7) +
    flat('M280 212C306 184 380 176 420 200C450 226 440 290 396 300C344 312 282 296 272 262C266 242 270 224 280 212Z', '#6fdcc6', 0.7) +
    flat('M108 178C104 128 152 104 196 108C246 100 298 122 298 172C300 220 262 246 252 290C244 340 160 340 148 292C140 248 112 226 108 178Z', C.shallow, 0.75) +
    ripple(24, 172) + ripple(150, 60) + ripple(214, 44, 11) + ripple(356, 128, 10) + ripple(238, 92, 8) + ripple(128, 336, 10) + ripple(262, 350, 11) + ripple(92, 340) + ripple(350, 330, 8) + ripple(14, 40, 10, 0.4) + ripple(140, 20, 8, 0.4) + ripple(250, 14, 9) + ripple(372, 24, 8) + ripple(60, 372, 9) + ripple(196, 380, 9) +
    (Object.keys(ROUTES) as RegionId[]).slice(1).map((id) => `<path d="${ROUTES[id]}" fill="none" stroke="${C.foam}" stroke-width="3" stroke-dasharray="1 9" opacity=".85"/>`).join('') +
    island() +
    compass(34, 334) +
    // Ilhotas e pedras que dão escala.
    placed(shape('M-12 4Q-10 -5 0 -5Q11 -5 13 4Q0 8 -12 4Z', C.sand) + palm(0, 3, -4, -14, 0.5), 372, 160, 1, 0, 1.4) +
    placed(shape('M-9 4L-4 -9L2 -3L6 -7L10 4Q0 8 -9 4Z', C.stoneDark) + flat('M2 -3L6 -7L10 4Q6 6 3 5Z', SHADE, 0.25), 154, 100, 1, 0, 1.4) +
    placed(shape('M-7 3L-2 -6L3 -1L7 3Q0 6 -7 3Z', C.stoneDark), 22, 130, 1, 0, 1.4)
  }</g>`;
}

/** O barco da viagem, de perfil para a direita e com a água na origem. */
export const SAILBOAT = `<g stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${
  oval(-2, 3, 24, 5, C.foam, 'stroke="none" opacity=".8"') +
  line('M-22 4q-8 2 -14 0M-24 0q-6 0 -10 -2', C.foam, 2.2) +
  shape('M2 -34Q18 -26 19 -10H2Z', C.white) + flat('M13 -24Q18 -18 18 -11H11Q14 -18 13 -24Z', SHADE, 0.15) + shape('M-2 -28Q-14 -22 -14 -11H-2Z', '#ff9d3c') + tube('M0 -6V-37', C.wood, 1.8, 2.2) + shape('M0 -37L9 -34L0 -31Z', C.red, 'stroke-width="1.2"') +
  shape('M-19 -7Q0 -3 23 -9Q20 4 12 5H-11Q-18 4 -19 -7Z', C.red) + flat('M-17.6 -3.4Q0 0 21 -5.4L20 -2.6Q0 3 -16.6 -.6Z', C.white) + flat('M22 -8Q19 3.6 11 4.2H4Q15 2 17.6 -7Z', SHADE, 0.22)
}</g>`;
