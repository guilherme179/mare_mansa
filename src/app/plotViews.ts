import type { SaveData } from '../../shared/save';
import { MAX_PLOTS } from '../config/garden';
import { cropOf, growth, isRipe } from '../gameplay/garden';
import type { PlotView } from '../entities/Garden';

/** Traduz a horta do save para o que a cena mostra: sempre todos os canteiros, mesmo os ainda não comprados. */
export function plotViews(save: SaveData, now: number): PlotView[] {
  return Array.from({ length: MAX_PLOTS }, (_, i): PlotView => {
    const plot = save.garden[i];
    if (!plot) return { state: 'locked', cropId: null, progress: 0 };
    const crop = cropOf(plot);
    if (!crop) return { state: 'empty', cropId: null, progress: 0 };
    return { state: isRipe(plot, now) ? 'ready' : 'growing', cropId: crop.id, progress: growth(plot, now) };
  });
}
