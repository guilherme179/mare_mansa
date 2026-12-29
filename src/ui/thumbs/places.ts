import type { PlaceId } from '../../config/village';
import { C, ball, ground, line, miniFish, shape, thumb, tone, tube, xy } from './draw';
import { box, chimney, door, front, house, pane, smoke, view } from './house';

function home(wall: string, trim: string, roof: readonly [string, string], entry = C.woodDark): string {
  const v = view(11, 45.5);
  return (
    ground(C.grass) +
    house(
      { view: v, w: 31, h: 19.5, d: 18, rise: 10, wall, post: trim, roof },
      door(v, 4, 8, 14, entry) +
        pane(v, 16, 6, 11, 9) +
        [0, 1, 2, 3].map((i) => ball(...v(17 + i * 3.1, 5.5, -1), 1.9, i % 2 ? C.pink : C.red, 'stroke-width="1"')).join(''),
      chimney(v, 19, 22, 11, C.stone),
    ) +
    smoke(39, 13)
  );
}

function tackle(): string {
  const v = view(8, 45.5);
  return (
    ground(C.sand) +
    house(
      { view: v, w: 33, h: 20, d: 18, rise: 10, wall: C.woodLight, post: C.woodDark, roof: [C.pine, C.teal] },
      door(v, 4, 8, 13, C.teal) +
        pane(v, 15, 6, 15, 8, C.cream) +
        box(v, [14, 3, -4], [17, 2.2, 4], C.wood, 'stroke-width="1.4"') +
        [0, 1, 2].map((i) => ball(...v(17 + i * 5, 6.5, -3), 2, i % 2 ? C.yellow : C.red, 'stroke-width="1.2"')).join(''),
    ) +
    shape(front(v, 6, 21.5, 21, 9.5, -4), C.cream) +
    miniFish(...v(16.5, 26.2, -4), 0.72, C.blue, 14, 1.4) +
    // Balde com varas.
    tube('M51 50L47 27M53 50L54 25M55 50L60 29', C.woodLight, 1.2, 2.2) +
    shape('M47 47h12l-1.5 10h-9Z', C.woodDark) +
    line('M48 51h10', tone(C.woodDark, 0.4), 1.2) +
    line(`M${xy([47, 27])}q-3 4 -1 9`, C.white, 0.8)
  );
}

/** Lugares que aparecem como cartão. O restaurante mostra o peixe do dia. */
const DRAWINGS: Record<Exclude<PlaceId, 'restaurant'>, string> = {
  tackle: tackle(),
  cida: home(C.pink, C.cream, [C.red, C.roofDark]),
  blueHouse: home(C.blue, C.white, [C.wood, C.woodDark]),
  yellowHouse: home(C.yellow, C.teal, [C.roof, C.roofDark], C.teal),
};

export const placeIcon = (id: keyof typeof DRAWINGS): string => thumb(DRAWINGS[id]);
