import { MathUtils } from 'three';
import type { Approach } from '../../data/fishPatterns';
import type { AnglingState } from '../../gameplay/fishing';
import { isAim } from '../../gameplay/fishing';

/** Lugar em volta da isca: `x` para a direita de quem pesca, `z` para longe, `y` a partir da superfície. */
export interface Place {
  x: number;
  y: number;
  z: number;
}

/** Segundos que o peixe leva da sombra ao longe até encostar na isca. */
export const APPROACH_SECONDS = 3.4;
/** Quando ele dá as beliscadas que não valem, em fração da chegada. */
const NIBBLES = [0.76, 0.88] as const;
/** Profundidade da isca. */
const BAIT = 0.34;

const spiral = Array.from({ length: 12 }, (_, i) => {
  const [t, a] = [i / 11, (i / 11) * Math.PI * 3.1];
  const r = MathUtils.lerp(3.4, 0.9, t);
  return [Math.cos(a) * r, MathUtils.lerp(-1, -BAIT, t), 0.4 + Math.sin(a) * r * 0.75] as const;
});

/** Caminho até a isca, que fica na origem. Todos terminam ao lado dela, de perfil para quem pesca. */
const PATHS: Record<Approach, readonly (readonly [number, number, number])[]> = {
  cardume: [[-6, -0.7, 2.6], [-3.6, -0.6, 1.6], [-0.8, -0.55, 2.1], [1.9, -0.5, 1.5], [2.2, -0.45, 0.3], [1, -BAIT, 0]],
  ronda: [...spiral, [1, -BAIT, 0]],
  fundo: [[2.2, -2.9, 1.7], [1.9, -2.2, 1.4], [1.6, -1.5, 0.9], [1.35, -0.9, 0.4], [1, -BAIT, 0]],
  flecha: [[-7.5, -0.7, 1.9], [-3, -0.55, 1.1], [1.8, -0.5, 1.1], [4.6, -0.6, 1.7], [5, -0.6, 0.7], [2.8, -0.45, 0.1], [1, -BAIT, 0]],
  passeio: [[-3.4, -1.1, 5], [-0.6, -0.9, 3.8], [2.2, -0.8, 3], [0.2, -0.65, 1.9], [-0.9, -0.5, 1.2], [0.9, -0.45, 1], [1.7, -0.4, 0.4], [1, -BAIT, 0]],
};

/** Curva suave pelos pontos do caminho. */
function along(points: readonly (readonly [number, number, number])[], t: number): Place {
  const at = MathUtils.clamp(t, 0, 1) * (points.length - 1);
  const i = Math.min(points.length - 2, Math.floor(at));
  const pick = (n: number) => points[MathUtils.clamp(n, 0, points.length - 1)]!;
  const [p0, p1, p2, p3, k] = [pick(i - 1), pick(i), pick(i + 1), pick(i + 2), at - i];
  const axis = (n: 0 | 1 | 2): number => {
    const [a, b, c, d] = [p0[n], p1[n], p2[n], p3[n]];
    return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3);
  };
  return { x: axis(0), y: axis(1), z: axis(2) };
}

export interface Visit extends Place {
  /** 0 longe da isca, 1 com a boca nela. */
  nibble: number;
  /** Ainda não apareceu ao longe. */
  hidden: boolean;
  /** 0 a 1: quanto da chegada já passou. */
  t: number;
}

/**
 * Onde está o peixe enquanto a linha espera. Conta de trás para a frente a partir da mordida:
 * ele sempre chega no mesmo passo, demore a mordida o que demorar.
 */
export function approach(style: Approach, untilBite: number, length: number, side: 1 | -1): Visit {
  const t = 1 - untilBite / APPROACH_SECONDS;
  const place = along(PATHS[style], MathUtils.clamp(t / 0.72, 0, 1) ** 0.9);
  const nibble = Math.max(...NIBBLES.map((at) => 1 - MathUtils.smoothstep(Math.abs(t - at), 0, 0.045)));
  // Encosta o focinho, e não o meio do corpo.
  const reach = length / 2 + 0.16 - nibble * 0.2;
  return { x: place.x * side * Math.max(1, reach), y: place.y, z: place.z, nibble, hidden: t < 0, t: MathUtils.clamp(t, 0, 1) };
}

/** Na briga, a barra manda: o peixe corre de um lado para o outro conforme sobe e desce na coluna, e vem chegando. */
export function fight(fishPos: number, progress: number, distance: number): { distance: number; side: number } {
  // Nunca tão perto que o botão da tela esconda a boca com a boia.
  const near = MathUtils.lerp(1, 0.74, MathUtils.clamp(progress, 0, 1));
  return { distance: Math.max(4.3, distance * near), side: (fishPos - 0.5) * 3 * near };
}

/** Quanto a boia afunda: um tranco de verdade só na mordida, e um tremor nas beliscadas. */
export const dipOf = (state: AnglingState, nibble: number, time: number): number => {
  if (isAim(state)) return 0;
  if (state.phase === 'bite') return -0.26 + Math.sin(time * 26) * 0.07;
  if (state.phase === 'reeling') return -0.12 + Math.sin(time * 17) * 0.05;
  return -0.055 * nibble;
};
