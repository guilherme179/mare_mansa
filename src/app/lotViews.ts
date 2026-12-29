import type { SaveData } from '../../shared/save';
import type { BuildingId } from '../data/buildings';
import type { LotView } from '../entities/Lots';

/** Traduz o save para o que a cena precisa mostrar em cada terreno. */
export function lotViews(save: SaveData, now: number): LotView[] {
  return save.buildings.map(({ lotId, buildingId, readyAt, job }) => ({
    lotId,
    buildingId: buildingId as BuildingId,
    status: now < readyAt ? 'building' : !job ? 'idle' : now < job.endsAt ? 'working' : 'ready',
  }));
}
