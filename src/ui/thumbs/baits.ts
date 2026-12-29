import type { BaitDefinition } from '../../data/baits';
import { C, INK, SHADE, ball, contactShadow, dot, flat, line, oval, shape, sparkle, thumb, tone, tube } from './draw';

const hook = (d: string): string => tube(d, '#c9ced2', 1.6, 2.2);

const WORM = 'M20 46C10 40 13 27 23 28C33 29 30 43 40 43C51 43 53 29 45 20';

const DRAWINGS: Record<BaitDefinition['id'], string> = {
  minhoca:
    // Um punhado de terra e a minhoca saindo dele.
    contactShadow(32, 55, 26, 5) +
    shape('M7 53C8 45 16 43 21 45C27 38 38 39 42 45C49 42 57 46 57 53C50 59 14 59 7 53Z', C.woodDark) +
    flat('M10 51C12 46.5 17 46 21.5 47.5C27 41.5 35 41 39 44.5C30 44.5 25 51 10 51Z', tone(C.woodDark, 0.3)) +
    dot(26, 53, 1.5, C.woodLight) + dot(47, 51.5, 1.7, C.woodLight) + dot(16, 54, 1.2, C.woodLight) +
    tube(WORM, '#e9828d', 8.5) +
    line('M17.5 44C11 38 15 29 23 30M41 41.5C49 41 50 30 43.5 21.5', '#ffc0bd', 2.2) +
    line('M12.5 37l5.5 -1.5M14 31l5 3M24 25.5l-1.5 5.5M28.5 33.5l5 -3M31 39l5.5 -3M38 40v6.5M44 39.5l3 5.5M47 34.5l6 1.5M46.5 28.5l5.5 -1.5', '#b94f63', 1.3) +
    dot(42.3, 19.5, 1.3, INK) + dot(47, 18, 1.3, INK) + line('M44.5 22.5q1.8 .8 2.7 -.8', INK, 1.1),
  camarao:
    contactShadow(33, 56, 20, 4) +
    // Antenas e patinhas ficam por trás do corpo.
    line('M17 26C8 24 5 15 8 7M18 23C13 18 13 10 18 5', '#b8482c', 1.5) +
    tube('M22 32L18.5 42M28.5 30L25.5 43M36 31L32.5 44.5M41 36L38 47', '#e8794a', 1.5, 2) +
    shape('M46 45C52 43 58 45 60 50C54 50 53 51 52 52C54 55 53 58 50 60C46 57 43 53 42 48Z', '#e2693f') +
    line('M46 48L55 48.5M46 50L49.5 56', '#a93f27', 1.2) +
    shape('M14 27C16 15 30 9 42 13C56 18 60 34 50 47C47 50 42 49 41 46C45 39 44 32 37 30C31 29 27 35 21 34C17 33 14 31 14 27Z', '#f58f5c') +
    flat('M17 24C21 15.5 32 11.5 41.5 14.8C49 17.5 53 23 53.5 29C47 19 30 15 17 24Z', '#ffc79a') +
    line('M31 12Q36 20 34 29.5M40 12.8Q43 21 39.5 30.5M48.5 17Q48 25 42.5 32.5M54 25Q50 31 44 37M54 35Q49 38 44.5 41', '#b8482c', 1.5) +
    shape('M14 27L6 23.5L16 22Z', '#f58f5c', 'stroke-width="1.4"') +
    dot(22, 24.5, 2.6, INK) + dot(21.3, 23.7, 0.9, '#ffffff'),
  especial:
    contactShadow(31, 56, 22, 3.5) +
    // Plumas do rabo.
    shape('M44 26C52 17 58 18 62 14C61 22 59 25 57 27C60 28 61 31 61 35C54 34 48 33 44 30Z', C.teal) +
    shape('M45 27C52 23 56 24 60 23C57 28 53 31 45 30Z', C.yellow, 'stroke-width="1.2"') +
    hook('M21 40V46a4.5 4.5 0 0 0 9 0M21 46a4.5 4.5 0 0 1 -9 0') +
    hook('M41 37V43a4.5 4.5 0 0 0 9 0M41 43a4.5 4.5 0 0 1 -9 0') +
    shape('M5 29C10 16 32 12 47 27C48 28 48 29.5 47 30.5C35 45 11 43 5 29Z', C.red) +
    flat('M6 30.5C16 35 34 35 46.5 30.7C35 43.5 12 41.5 6 30.5Z', C.cream) +
    flat('M10 33.5C20 37 33 36.5 42 34.5C32 42.5 17 41 10 33.5Z', SHADE, 0.16) +
    flat('M10 24C16 17.5 29 16.5 38 22C28 20.5 18 21 10 24Z', '#ff9d84') +
    line('M25 19Q29 28 24.5 38M31 19Q35 28 31 38M37 21.5Q40 28 37 35.5', '#f2b632', 2.2) +
    ball(14.5, 26.5, 4.6, C.white, 'stroke-width="1.5"') + dot(14, 26.5, 2.5, INK) + dot(13.2, 25.6, 0.9, '#ffffff') +
    oval(4, 29, 2, 2, '#c9ced2', 'stroke-width="1.3"') +
    sparkle(13, 10, 5.5) + sparkle(50, 52, 4),
};

/** Miniatura de cada isca. */
export const baitIcon = (id: BaitDefinition['id']): string => thumb(DRAWINGS[id]);
