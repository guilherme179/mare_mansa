import type { SaveData } from '../../shared/save';
import type { BuildingId } from '../data/buildings';
import { incomeState } from '../gameplay/income';
import type { LotView } from '../entities/Lots';

/** Traduz o save para o que a cena precisa mostrar em cada terreno. */
export function lotViews(save: SaveData, now: number): LotView[] {
  return save.buildings.map((building) => {
    const { lotId, buildingId, readyAt, job } = building;
    // O aviso amarelo aparece quando há pelo menos uma hora de renda.
    const income = incomeState(save, building, now);
    const rich = !!income && income.amount >= income.perHour;
    return {
    lotId,
    buildingId: buildingId as BuildingId,
    status: now < readyAt ? 'building' : rich ? 'ready' : !job ? 'idle' : now < job.endsAt ? 'working' : 'ready',
    };
  });
}
