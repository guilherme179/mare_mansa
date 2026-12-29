import { EXPEDITIONS } from '../config/fishing';
import { INITIAL_SAVE } from '../config/game';
import { SAVE_VERSION, type Expedition, type Order, type PlacedBuilding, type SaveData, type TutorialStatus } from '../../shared/save';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const counts = (v: Record<string, unknown>): Record<string, number> =>
  Object.fromEntries(Object.entries(v).filter(([, n]) => isCount(n))) as Record<string, number>;

const isExpedition = (v: unknown): v is Expedition =>
  isRecord(v) && typeof v.durationId === 'string' && [v.startedAt, v.endsAt, v.seed, v.level, v.catches].every(isCount);

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);

const isBuilding = (v: unknown): v is PlacedBuilding =>
  isRecord(v) &&
  typeof v.buildingId === 'string' &&
  typeof v.lotId === 'string' &&
  isCount(v.readyAt) &&
  (v.job === null || (isRecord(v.job) && typeof v.job.output === 'string' && isCount(v.job.quantity) && isCount(v.job.endsAt)));

const isOrder = (v: unknown): v is Order =>
  isRecord(v) &&
  isCount(v.id) &&
  isCount(v.availableAt) &&
  typeof v.customerId === 'string' &&
  Array.isArray(v.lines) &&
  v.lines.every((l) => isRecord(l) && typeof l.speciesId === 'string' && typeof l.form === 'string' && isCount(l.quantity));

const TUTORIAL_STATUS: readonly unknown[] = ['new', 'active', 'done'] satisfies TutorialStatus[];

/** Converte um save armazenado para a versão atual; null se for irrecuperável. */
export function migrateSave(raw: unknown): SaveData | null {
  if (!isRecord(raw) || !isRecord(raw.player) || !isRecord(raw.inventory) || !Array.isArray(raw.buildings)) return null;
  // v1 não tinha coleção nem expedição; v2 não tinha construções de verdade nem pedidos.
  let data: Record<string, unknown> = raw;
  if (data.version === 1) data = { ...data, version: 2, discovered: {}, expedition: null };
  if (data.version === 2) data = { ...data, version: 3, buildings: [], orders: [], orderSerial: 1 };
  // v3 não tinha melhorias, enfeites nem metas; a expedição não guardava a carga.
  if (data.version === 3) {
    const trip = data.expedition;
    data = {
      ...data,
      version: 4,
      upgrades: {},
      decorations: [],
      claimedGoals: [],
      stats: {},
      expedition: isRecord(trip) ? { ...trip, catches: EXPEDITIONS.find((e) => e.id === trip.durationId)?.catches ?? 3 } : null,
    };
  }
  // v4 não tinha iscas.
  if (data.version === 4) data = { ...data, version: 5, baits: {}, activeBait: null };
  // v5 não tinha tutorial: só quem nunca jogou passa por ele.
  if (data.version === 5) {
    const played = data.buildings instanceof Array && data.buildings.length > 0;
    const caught = isRecord(data.stats) && Number(data.stats.caught) > 0;
    const experienced = Number(raw.player.totalXp) > INITIAL_SAVE.player.totalXp;
    data = { ...data, version: SAVE_VERSION, tutorial: played || caught || experienced ? 'done' : 'new' };
  }
  const { coins, gems, totalXp } = raw.player;
  if (data.version !== SAVE_VERSION || !isCount(coins) || !isCount(totalXp) || !isRecord(data.discovered)) return null;
  return {
    version: SAVE_VERSION,
    player: { coins: coins as number, gems: isCount(gems) ? (gems as number) : 0, totalXp: totalXp as number },
    inventory: counts(raw.inventory),
    discovered: counts(data.discovered),
    expedition: isExpedition(data.expedition) ? data.expedition : null,
    buildings: Array.isArray(data.buildings) ? data.buildings.filter(isBuilding) : [],
    orders: Array.isArray(data.orders) ? data.orders.filter(isOrder) : [],
    orderSerial: isCount(data.orderSerial) ? (data.orderSerial as number) : 1,
    upgrades: isRecord(data.upgrades) ? counts(data.upgrades) : {},
    decorations: strings(data.decorations),
    claimedGoals: strings(data.claimedGoals),
    baits: isRecord(data.baits) ? counts(data.baits) : {},
    activeBait: typeof data.activeBait === 'string' ? data.activeBait : null,
    stats: { caught: 0, sold: 0, orders: 0, expeditions: 0, produced: 0, ...(isRecord(data.stats) ? counts(data.stats) : {}) },
    tutorial: TUTORIAL_STATUS.includes(data.tutorial) ? (data.tutorial as TutorialStatus) : 'done',
  };
}
