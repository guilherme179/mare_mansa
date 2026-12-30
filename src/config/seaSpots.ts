import type { RegionId } from '../data/fish';
import { LAYOUT } from './world';

/** Um lugar de pesca visto por quem segura a vara. */
export interface FishingSpot {
  /** Olhos de quem pesca, no plano da vila (u, altura, v). */
  eye: readonly [number, number, number];
  /** Para onde se lança, em radianos: 0 aponta para a câmera da vila, como as rotações dos modelos. */
  heading: number;
  /** Distância da boia, do lance mais fraco ao mais forte. */
  reach: readonly [number, number];
  /** Onde o boneco fica de pé (u, altura, v). No barco, a partir do meio do casco e virado com ele. */
  stand: readonly [number, number, number];
}

export type FarSeaId = Exclude<RegionId, 'costa-rasa'>;

export interface SeaSpot {
  view: { u: number; v: number; zoom: number };
  boat: { u: number; v: number; rotation: number };
  fishing: FishingSpot;
}

/** O céu de cada lugar, que só aparece em primeira pessoa. */
export interface SkyLook {
  top: number;
  /** Cor do horizonte, onde a água some. */
  haze: number;
  clouds: number;
  /** Direção do sol, em radianos como `heading`; null deixa o céu sem sol. */
  sun: number | null;
}

/** Ponto na água à frente de quem pesca, `side` para a direita. */
export function ahead({ eye, heading }: FishingSpot, distance: number, side = 0): [u: number, v: number] {
  const [s, c] = [Math.sin(heading), Math.cos(heading)];
  return [eye[0] + s * distance - c * side, eye[2] + c * distance + s * side];
}

/**
 * Monta um lugar em volta do ponto que a câmera olha ao chegar. Quem pesca fica de pé na proa,
 * e lança para o lado em que o cenário aparece no fundo.
 */
function spot(u: number, v: number, zoom: number, heading: number, boatAt: readonly [number, number] = [2.75, 0.5], rotation = -1.2): SeaSpot {
  const boat = { u: u + boatAt[0], v: v + boatAt[1], rotation };
  const bow = 1.35;
  return {
    view: { u, v, zoom },
    boat,
    fishing: { eye: [boat.u + Math.sin(rotation) * bow, 2.5, boat.v + Math.cos(rotation) * bow], heading, reach: [4.4, 6.4], stand: [0, 0.12, 1.25] },
  };
}

/**
 * Os cenários de pesca longe da ilha: onde a câmera olha, o barco e de onde se lança.
 * Ficam afastados o bastante para, no zoom mínimo, nenhum enxergar a ilha nem outro mar.
 */
export const SEA_SPOTS: Record<FarSeaId, SeaSpot> = {
  recife: spot(-200, 20, 1.3, -2),
  'aguas-profundas': spot(-200, 210, 1.25, -2),
  'mar-aberto': spot(200, 210, 1.15, -2),
  'ilha-tropical': spot(200, 20, 1.2, -2, [2.75, 1.3]),
};

/** Ponta do cais da vila. */
export const DOCK_SPOT: FishingSpot = LAYOUT.fishing;

export const spotOf = (region: RegionId): FishingSpot => (isFarSea(region) ? SEA_SPOTS[region].fishing : DOCK_SPOT);

export const SKIES: Record<RegionId, SkyLook> = {
  'costa-rasa': { top: 0x4fa9e2, haze: 0xd4f1f0, clouds: 0xffffff, sun: null },
  recife: { top: 0x3fa6e6, haze: 0xcdf5ec, clouds: 0xffffff, sun: null },
  'aguas-profundas': { top: 0x41618c, haze: 0xb4cbdc, clouds: 0xd3dfea, sun: null },
  'mar-aberto': { top: 0x3f8fdd, haze: 0xdcf0f6, clouds: 0xffffff, sun: -1.35 },
  'ilha-tropical': { top: 0x63b3e4, haze: 0xffe4b4, clouds: 0xfff1d6, sun: -1.5 },
};

export const isFarSea = (id: string): id is FarSeaId => Object.hasOwn(SEA_SPOTS, id);
