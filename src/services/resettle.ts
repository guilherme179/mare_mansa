/** Mudança para a ilha maior (save v13): os enfeites acompanham o que tinham por perto. */
import type { PlacedDecoration } from '../../shared/save';
import type { AreaId } from '../config/areas';
import { decorationById } from '../config/decorations';
import { HAMMOCK, POND, SCENERY } from '../config/scenery';
import { PLACES } from '../config/village';
import { LAYOUT } from '../config/world';
import { nearestSpot, spotRefusal } from '../gameplay/decorating';

type At = { u: number; v: number };
type Move = readonly [oldU: number, oldV: number, now: At];

const lot = (id: string): At => LAYOUT.lots.find((l) => l.id === id)!;
const hero = (id: AreaId): At => ({ u: SCENERY[id].hero[0], v: SCENERY[id].hero[1] });

/** Onde cada coisa ficava na ilha antiga e onde está agora. */
const MOVES: readonly Move[] = [
  [-5, -6.5, LAYOUT.cabin], [5.2, -5.5, LAYOUT.stall], [6.75, 0.45, LAYOUT.garden], [1.5, 0.8, { u: 1.5, v: 0.8 }],
  [-9, -2.8, LAYOUT.fishRack], [-3.8, 0.4, LAYOUT.rowboat], [13.6, 6, LAYOUT.lighthouse],
  [0.2, -10.2, lot('centro')], [9.8, -4.2, lot('leste')], [-10.8, -6.4, lot('oeste')], [7.2, -11, lot('fundos')], [-9, -17, lot('noroeste')],
  [0, -20, lot('norte')], [11, -18, lot('nordeste')], [-18, -8.5, lot('ponta-oeste')], [18, -8, lot('ponta-leste')],
  [13.8, -2.8, PLACES.tackle], [-14.8, -11.4, PLACES.restaurant], [-5.2, -15.4, PLACES.cida], [5.4, -16.8, PLACES.blueHouse], [15.2, -12.8, PLACES.yellowHouse],
  [-31.4, -12, lot('enseada-1')], [-38, -11.8, lot('enseada-2')], [-37.5, -2.7, hero('enseada')], [-29.6, -4.7, HAMMOCK],
  [-3, -37.6, lot('bosque-1')], [5.4, -37.6, lot('bosque-2')], [-9.4, -35.6, hero('bosque')], [10.2, -38.8, POND],
  [29.4, -12.4, lot('mirante-1')], [39, -14, lot('mirante-2')], [42.5, -10.7, hero('mirante')],
];

/** Leva cada enfeite para perto do mesmo vizinho. O que não couber volta para a loja pelo preço inteiro. */
export function resettle(decorations: readonly PlacedDecoration[], open: readonly AreaId[]): { decorations: PlacedDecoration[]; coins: number } {
  const placed: PlacedDecoration[] = [];
  let coins = 0;
  for (const { id, u, v, rotation } of decorations) {
    const far = ([ou, ov]: Move): number => Math.hypot(u - ou, v - ov);
    const [ou, ov, now] = MOVES.reduce((best, move) => (far(move) < far(best) ? move : best));
    const spot = nearestSpot(placed, id, { u: now.u + u - ou, v: now.v + v - ov, rotation }, open);
    if (spotRefusal(placed, id, spot, null, open)) coins += decorationById(id)?.cost ?? 0;
    else placed.push({ id, ...spot });
  }
  return { decorations: placed, coins };
}
