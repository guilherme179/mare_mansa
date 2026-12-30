/** Enfeites livres: comprar, colocar, mudar de lugar e devolver. */
import type { PlacedDecoration, SaveData } from '../../shared/save';
import { areaAt, AREAS, type AreaId } from '../config/areas';
import { decorationById, DECORATING } from '../config/decorations';
import { MAX_HEARTS } from '../config/friendship';
import { SCENERY } from '../config/scenery';
import { PLACES } from '../config/village';
import { LAYOUT } from '../config/world';
import { distanceToPaths, gardenDistance, shoreDistance } from '../world/terrain';
import { decorationLimit, openAreas } from './areas';
import { addCoins } from './economy';
import { festivalGifts } from './festivals';
import { heartsOf } from './friendship';
import { levelFromXp } from './progression';

export type Spot = Pick<PlacedDecoration, 'u' | 'v' | 'rotation'>;
export type SpotRefusal = 'water' | 'wild' | 'path' | 'blocked' | 'decoration';
export type DecorationRefusal = SpotRefusal | 'unknown' | 'level' | 'coins' | 'full' | 'gift' | 'placed';

type Circle = readonly [u: number, v: number, radius: number];

/** Retângulo girado: meia largura e quanto ocupa para trás e para a frente do centro. */
interface Block {
  u: number;
  v: number;
  rotation: number;
  half: number;
  back: number;
  front: number;
}

const { cabin, stall, dock, fishRack, fence, rowboat, lighthouse } = LAYOUT;
const BLOCKS: readonly Block[] = [
  // Terrenos vazios também: ali ainda vai nascer uma construção.
  ...LAYOUT.lots.map((l) => ({ ...l, half: 2, back: 1.5, front: 1.9 })),
  ...Object.entries(PLACES).map(([id, p]) => ({ ...p, half: 2, back: 1.4, front: id === 'restaurant' ? 3 : 1.6 })),
  { ...cabin, half: 2.5, back: 2, front: 3.2 },
  { ...stall, half: 1.6, back: 1.2, front: 1.4 },
  { ...fishRack, half: 1.5, back: 0.5, front: 0.3 },
  { u: dock.u, v: dock.startV, rotation: 0, half: dock.width / 2, back: 0.5, front: dock.length },
  { u: (fence.fromU + fence.toU) / 2, v: fence.v, rotation: 0, half: (fence.toU - fence.fromU) / 2, back: 0.1, front: 0.1 },
];

const around = (spots: readonly (readonly [number, number])[], radius: number): Circle[] => spots.map(([u, v]) => [u, v, radius]);
const CIRCLES: readonly Circle[] = [
  ...around([...LAYOUT.roundTrees, ...LAYOUT.pines], 0.4),
  ...around(LAYOUT.bushes, 0.6),
  ...around(LAYOUT.rocks, 0.9),
  ...around(LAYOUT.crates, 0.4),
  ...around(LAYOUT.barrels, 0.3),
  ...around(LAYOUT.lanterns, 0.2),
  [rowboat.u, rowboat.v, 1.1],
  [lighthouse.u, lighthouse.v, 2.6],
  ...AREAS.map((a): Circle => [a.sign.u, a.sign.v, 0.5]),
  ...Object.values(SCENERY).flatMap((s) => s.blocks),
];

/** Onde a peça toca o chão, no plano da vila. */
export function feetOf(id: string, { u, v, rotation }: Spot): Circle[] {
  const [cos, sin] = [Math.cos(rotation), Math.sin(rotation)];
  return (decorationById(id)?.feet ?? []).map(([x, z, r]) => [u + x * cos + z * sin, v - x * sin + z * cos, r]);
}

function hits([u, v, r]: Circle, b: Block): boolean {
  const [du, dv, cos, sin] = [u - b.u, v - b.v, Math.cos(b.rotation), Math.sin(b.rotation)];
  const x = Math.max(0, Math.abs(du * cos - dv * sin) - b.half);
  const forward = du * sin + dv * cos;
  return Math.hypot(x, Math.max(0, forward - b.front, -b.back - forward)) < r;
}

const touches = (feet: readonly Circle[], others: readonly Circle[]): boolean => feet.some(([u, v, r]) => others.some(([ou, ov, or]) => Math.hypot(u - ou, v - ov) < r + or - DECORATING.overlap));

/** Por que a peça não cabe ali; null se cabe. `ignore` é a própria peça, quando ela muda de lugar; `open`, as áreas novas já abertas. */
export function spotRefusal(placed: readonly PlacedDecoration[], id: string, spot: Spot, ignore: number | null = null, open: readonly AreaId[] = []): SpotRefusal | null {
  const feet = feetOf(id, spot);
  const refusal = feetRefusal(feet, open);
  if (refusal) return refusal;
  return touches(feet, placed.flatMap((p, i) => (i === ignore ? [] : feetOf(p.id, p)))) ? 'decoration' : null;
}

/** O mesmo, só para o chão: água, mata, rua e o que já faz parte da ilha. */
export function feetRefusal(feet: readonly Circle[], open: readonly AreaId[]): SpotRefusal | null {
  if (feet.some(([u, v, r]) => shoreDistance(u, v) < DECORATING.shore + r * 0.7)) return 'water';
  if (feet.some(([u, v]) => { const area = areaAt(u, v); return area && !open.includes(area); })) return 'wild';
  if (feet.some(([u, v, r]) => distanceToPaths(u, v) < DECORATING.path + r)) return 'path';
  if (feet.some((f) => gardenDistance(f[0], f[1]) < f[2] + 0.1 || BLOCKS.some((b) => hits(f, b)))) return 'blocked';
  return touches(feet, CIRCLES) ? 'blocked' : null;
}

const toGrid = (n: number): number => Math.round(n / DECORATING.snap) / Math.round(1 / DECORATING.snap);

/** Pontas de uma cerquinha. */
function ends({ u, v, rotation }: Spot): (readonly [number, number])[] {
  const half = decorationById('fence')!.width / 2;
  return [-half, half].map((x) => [u + x * Math.cos(rotation), v - x * Math.sin(rotation)] as const);
}

/** Alinha a peça à malha; uma cerquinha perto de outra se emenda nela. */
export function snapSpot(placed: readonly PlacedDecoration[], id: string, spot: Spot, ignore: number | null = null, open: readonly AreaId[] = []): Spot {
  if (id === 'fence') {
    let best: Spot | null = null;
    let distance: number = DECORATING.magnet;
    const mine = ends(spot);
    placed.forEach((other, i) => {
      if (other.id !== 'fence' || i === ignore) return;
      for (const [ou, ov] of ends(other)) {
        for (const [u, v] of mine) {
          const gap = Math.hypot(ou - u, ov - v);
          const joined = { ...spot, u: spot.u + ou - u, v: spot.v + ov - v };
          if (gap >= distance || spotRefusal(placed, id, joined, ignore, open)) continue;
          distance = gap;
          best = joined;
        }
      }
    });
    if (best) return best;
  }
  return { ...spot, u: toGrid(spot.u), v: toGrid(spot.v) };
}

/** Lugar livre mais perto do ponto pedido; o próprio ponto, se não houver nenhum por perto. */
export function nearestSpot(placed: readonly PlacedDecoration[], id: string, from: Spot, open: readonly AreaId[] = []): Spot {
  const start = snapSpot(placed, id, from, null, open);
  if (!spotRefusal(placed, id, start, null, open)) return start;
  for (let radius = 0.4; radius <= DECORATING.search; radius += 0.4) {
    const steps = Math.ceil((Math.PI * 2 * radius) / 0.4);
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const spot = { ...from, u: toGrid(from.u + Math.cos(a) * radius), v: toGrid(from.v + Math.sin(a) * radius) };
      if (!spotRefusal(placed, id, spot, null, open)) return spot;
    }
  }
  return start;
}

/** Onde sugerir a próxima cópia: de um dos lados da que acabou de ser colocada. */
export function nextSpot(placed: readonly PlacedDecoration[], id: string, last: Spot, open: readonly AreaId[] = []): Spot {
  const width = decorationById(id)?.width ?? 1;
  const beside = [1, -1].map((side) => ({ ...last, u: last.u + side * width * Math.cos(last.rotation), v: last.v - side * width * Math.sin(last.rotation) }));
  return beside.map((s) => snapSpot(placed, id, s, null, open)).find((s) => !spotRefusal(placed, id, s, null, open)) ?? nearestSpot(placed, id, last, open);
}

/** Quantas peças de presente o jogador já ganhou deste tipo; infinitas para as da loja. */
export function copiesOf(save: SaveData, id: string): number {
  const gift = decorationById(id)?.gift;
  if (!gift) return Infinity;
  return 'friend' in gift ? Number(heartsOf(save, gift.friend) >= MAX_HEARTS) : festivalGifts(save, gift.festival);
}

/** Por que não dá para comprar mais um; null se dá. Aqui e abaixo, sem `now` nenhuma área nova conta como aberta. */
export function buyRefusal(save: SaveData, id: string, now = 0): DecorationRefusal | null {
  const decoration = decorationById(id);
  if (!decoration) return 'unknown';
  if (levelFromXp(save.player.totalXp).level < decoration.minLevel) return 'level';
  const copies = copiesOf(save, id);
  if (!copies) return 'gift';
  if (save.decorations.filter((d) => d.id === id).length >= copies) return 'placed';
  if (save.decorations.length >= decorationLimit(save, now)) return 'full';
  return save.player.coins < decoration.cost ? 'coins' : null;
}

export function placeDecoration(save: SaveData, id: string, { u, v, rotation }: Spot, now = 0): { save: SaveData; refusal: DecorationRefusal | null } {
  const refusal = buyRefusal(save, id, now) ?? spotRefusal(save.decorations, id, { u, v, rotation }, null, openAreas(save, now));
  if (refusal) return { save, refusal };
  const paid = addCoins(save, -decorationById(id)!.cost);
  return { save: { ...paid, decorations: [...save.decorations, { id, u, v, rotation }] }, refusal: null };
}

export function moveDecoration(save: SaveData, index: number, { u, v, rotation }: Spot, now = 0): { save: SaveData; refusal: DecorationRefusal | null } {
  const piece = save.decorations[index];
  if (!piece) return { save, refusal: 'unknown' };
  const refusal = spotRefusal(save.decorations, piece.id, { u, v, rotation }, index, openAreas(save, now));
  if (refusal) return { save, refusal };
  return { save: { ...save, decorations: save.decorations.map((d, i) => (i === index ? { ...d, u, v, rotation } : d)) }, refusal: null };
}

/** Devolve a peça pelo preço inteiro: experimentar não custa nada. */
export function returnDecoration(save: SaveData, index: number): { save: SaveData; coins: number } {
  const piece = save.decorations[index];
  if (!piece) return { save, coins: 0 };
  const coins = decorationById(piece.id)?.cost ?? 0;
  return { save: { ...addCoins(save, coins), decorations: save.decorations.filter((_, i) => i !== index) }, coins };
}

/** Tipos diferentes na vila: é o que atrai turistas, não a quantidade. */
export const decorationKinds = (save: SaveData): number => new Set(save.decorations.map((d) => d.id)).size;
