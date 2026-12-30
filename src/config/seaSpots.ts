import type { RegionId } from '../data/fish';
import { LAYOUT } from './world';

export interface FishingSpot {
  /** Vara (x, y, z no plano da vila) e boia na água (u, v). */
  rodBase: readonly [number, number, number];
  rodTip: readonly [number, number, number];
  bobber: readonly [number, number];
}

export type FarSeaId = Exclude<RegionId, 'costa-rasa'>;

export interface SeaSpot {
  view: { u: number; v: number; zoom: number };
  boat: { u: number; v: number; rotation: number };
  fishing: FishingSpot;
}

/**
 * Monta um lugar em volta do ponto que a câmera olha. O painel da pesca cobre a esquerda no
 * computador e a parte de baixo no celular: o barco fica à direita do centro e a boia, logo
 * antes do painel, na direção da proa.
 */
function spot(u: number, v: number, zoom: number, boatAt: readonly [number, number] = [2.75, 0.5], rotation = -1.2): SeaSpot {
  const boat = { u: u + boatAt[0], v: v + boatAt[1], rotation };
  const ahead = (distance: number): [number, number] => [boat.u + Math.sin(rotation) * distance, boat.v + Math.cos(rotation) * distance];
  const [base, tip, bobber] = [ahead(1.8), ahead(3.45), ahead(5.2)];
  return {
    view: { u, v, zoom },
    boat,
    fishing: { rodBase: [base[0], 0.72, base[1]], rodTip: [tip[0], 2.35, tip[1]], bobber: [bobber[0], bobber[1] + 0.5] },
  };
}

/**
 * Os cenários de pesca longe da ilha: onde a câmera olha, o barco e de onde sai a linha.
 * Ficam afastados o bastante para, no zoom mínimo, nenhum enxergar a ilha nem outro mar.
 */
export const SEA_SPOTS: Record<FarSeaId, SeaSpot> = {
  recife: spot(-150, 20, 1.3),
  'aguas-profundas': spot(-150, 170, 1.25),
  'mar-aberto': spot(150, 170, 1.15),
  'ilha-tropical': spot(150, 20, 1.2, [2.75, 1.3]),
};

/** Ponta do cais da vila. */
export const DOCK_SPOT: FishingSpot = LAYOUT.fishing;

export const isFarSea = (id: string): id is FarSeaId => Object.hasOwn(SEA_SPOTS, id);
