import { WAVES, WAVE_FULL_DEPTH } from '../config/waves';
import { terrainHeight } from './terrain';

export function waveHeight(u: number, v: number, time: number): number {
  let h = 0;
  for (const w of WAVES) {
    h += w.amplitude * Math.sin((u * w.dirU + v * w.dirV) * w.frequency + time * w.speed);
  }
  const depth = -terrainHeight(u, v);
  const t = Math.min(1, Math.max(0, depth / WAVE_FULL_DEPTH));
  return h * t * t * (3 - 2 * t);
}
