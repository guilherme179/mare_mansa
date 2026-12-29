import type { SaveData } from '../../shared/save';
import type { BuildingId } from '../data/buildings';
import { honeyState } from '../gameplay/apiary';
import { incomeState } from '../gameplay/income';
import { isRenovating, levelOf } from '../gameplay/renovation';
import type { LotView } from '../entities/Lots';

/** Traduz o save para o que a cena precisa mostrar em cada terreno. */
export function lotViews(save: SaveData, now: number): LotView[] {
  return save.buildings.map((building) => {
    const { lotId, buildingId, readyAt, job } = building;
    // O aviso amarelo aparece quando há pelo menos uma hora de renda.
    const income = incomeState(save, building, now);
    const rich = !!income && income.amount >= income.perHour;
    const honey = (honeyState(building, now)?.amount ?? 0) >= 2;
    // A Cozinha tem vários preparos ao mesmo tempo: um pronto já vale o aviso.
    const ends = buildingId === 'kitchen' ? save.kitchen.jobs.map((j) => j.endsAt) : job ? [job.endsAt] : [];
    const done = rich || honey || ends.some((end) => now >= end);
    return {
      lotId,
      buildingId: buildingId as BuildingId,
      level: levelOf(building, now),
      renovating: isRenovating(building, now),
      status: now < readyAt ? 'building' : done ? 'ready' : ends.length ? 'working' : 'idle',
    };
  });
}
