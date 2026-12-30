import type { RegionId } from '../data/fish';
import { LAYOUT } from './world';

export interface FishingSpot {
  /** Vara (x, y, z no plano da vila) e boia na água (u, v). */
  rodBase: readonly [number, number, number];
  rodTip: readonly [number, number, number];
  bobber: readonly [number, number];
}

export type FarSeaId = Exclude<RegionId, 'costa-rasa'>;

/** Os cenários de pesca longe da ilha: onde a câmera olha e de onde sai a linha. */
export const SEA_SPOTS: Record<FarSeaId, { view: { u: number; v: number; zoom: number }; fishing: FishingSpot }> = {
  recife: { view: { u: -90, v: 70, zoom: 1.4 }, fishing: { rodBase: [-89, 1, 70], rodTip: [-91, 2.2, 70.4], bobber: [-93, 70.5] } },
  'aguas-profundas': { view: { u: -30, v: 100, zoom: 1.4 }, fishing: { rodBase: [-29, 1, 100], rodTip: [-31, 2.2, 100.4], bobber: [-33, 100.5] } },
  'mar-aberto': { view: { u: 30, v: 100, zoom: 1.4 }, fishing: { rodBase: [31, 1, 100], rodTip: [29, 2.2, 100.4], bobber: [27, 100.5] } },
  'ilha-tropical': { view: { u: 90, v: 70, zoom: 1.4 }, fishing: { rodBase: [91, 1, 70], rodTip: [89, 2.2, 70.4], bobber: [87, 70.5] } },
};

/** Ponta do cais da vila. */
export const DOCK_SPOT: FishingSpot = LAYOUT.fishing;

export const isFarSea = (id: string): id is FarSeaId => Object.hasOwn(SEA_SPOTS, id);
