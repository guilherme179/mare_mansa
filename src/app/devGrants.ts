import type { SaveData } from '../../shared/save';
import { LEVEL_THRESHOLDS } from '../data/levels';

/** Atalhos de desenvolvimento, para testar o jogo sem horas de espera. O jogo publicado não os carrega. */

/** Sobe até um nível, sem nunca tirar experiência. `max` vai ao último. */
export function raiseTo(save: SaveData, level: string): SaveData {
  const index = level === 'max' ? LEVEL_THRESHOLDS.length - 1 : Number(level) - 1;
  const totalXp = LEVEL_THRESHOLDS[index];
  return totalXp === undefined ? save : { ...save, player: { ...save.player, totalXp: Math.max(save.player.totalXp, totalXp) } };
}

/** Termina agora tudo o que está em andamento: obras, produção, horta, fogões, barco e pedidos a caminho. */
export function finishAll(save: SaveData, now: number): SaveData {
  const done = (time: number): number => Math.min(time, now);
  return {
    ...save,
    buildings: save.buildings.map((b) => ({
      ...b,
      readyAt: done(b.readyAt),
      job: b.job && { ...b.job, endsAt: done(b.job.endsAt) },
      ...(b.upgradedAt === undefined ? {} : { upgradedAt: done(b.upgradedAt) }),
    })),
    areas: Object.fromEntries(Object.entries(save.areas).map(([id, time]) => [id, done(time)])),
    roads: { ...save.roads, upgradedAt: done(save.roads.upgradedAt) },
    garden: save.garden.map((p) => ({ ...p, readyAt: done(p.readyAt) })),
    kitchen: { ...save.kitchen, jobs: save.kitchen.jobs.map((j) => ({ ...j, endsAt: done(j.endsAt) })) },
    expedition: save.expedition && { ...save.expedition, endsAt: done(save.expedition.endsAt) },
    orders: save.orders.map((o) => ({ ...o, availableAt: done(o.availableAt) })),
  };
}
