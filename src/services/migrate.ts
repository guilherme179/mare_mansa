import { AREA_DECORATIONS, AREAS } from '../config/areas';
import { MAX_BUILDING_LEVEL } from '../config/buildingLevels';
import { DECORATING, OLD_SPOTS } from '../config/decorations';
import { EXPEDITIONS } from '../config/fishing';
import { INITIAL_SAVE } from '../config/game';
import { GARDEN, KITCHEN, MAX_PLOTS } from '../config/garden';
import { ROADS } from '../config/roads';
import { SEAS } from '../config/seas';
import { SAVE_VERSION, type Expedition, type FestivalEntry, type FishingLine, type Friend, type Kitchen, type Order, type OrderLine, type PlacedBuilding, type PlacedDecoration, type Plot, type SaveData, type TutorialStatus } from '../../shared/save';
import { resettle } from './resettle';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const counts = (v: Record<string, unknown>): Record<string, number> =>
  Object.fromEntries(Object.entries(v).filter(([, n]) => isCount(n))) as Record<string, number>;

const isExpedition = (v: unknown): v is Expedition =>
  isRecord(v) && typeof v.durationId === 'string' && typeof v.region === 'string' && [v.startedAt, v.endsAt, v.seed, v.level, v.catches].every(isCount);

const isFishingLine = (v: unknown): v is FishingLine =>
  isRecord(v) && typeof v.speciesId === 'string' && isCount(v.weightKg) && isCount(v.readyAt);

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);

const isBuilding = (v: unknown): v is PlacedBuilding =>
  isRecord(v) &&
  typeof v.buildingId === 'string' &&
  typeof v.lotId === 'string' &&
  isCount(v.readyAt) &&
  (v.job === null || (isRecord(v.job) && typeof v.job.output === 'string' && isCount(v.job.quantity) && isCount(v.job.endsAt)));

/** Descarta nível e reforma inválidos sem perder a construção. */
function building({ level, upgradedAt, ...rest }: PlacedBuilding): PlacedBuilding {
  if (!Number.isInteger(level) || level! < 2 || level! > MAX_BUILDING_LEVEL) return rest;
  return { ...rest, level: level!, upgradedAt: isCount(upgradedAt) ? upgradedAt! : 0 };
}

const isDecoration = (v: unknown): v is PlacedDecoration =>
  isRecord(v) && typeof v.id === 'string' && [v.u, v.v, v.rotation].every((n) => typeof n === 'number' && Number.isFinite(n));

const isLine = (l: unknown): l is OrderLine => isRecord(l) && typeof l.speciesId === 'string' && typeof l.form === 'string' && isCount(l.quantity);

const isOrder = (v: unknown): v is Order =>
  isRecord(v) && isCount(v.id) && isCount(v.availableAt) && typeof v.customerId === 'string' && Array.isArray(v.lines) && v.lines.every(isLine);

const isPlot = (v: unknown): v is Plot =>
  isRecord(v) && (v.cropId === null || typeof v.cropId === 'string') && isCount(v.plantedAt) && isCount(v.readyAt);

/** Sempre com ao menos os canteiros gratuitos. */
function garden(v: unknown): Plot[] {
  const plots = (Array.isArray(v) ? v.filter(isPlot) : []).slice(0, MAX_PLOTS);
  while (plots.length < GARDEN.freePlots) plots.push({ cropId: null, plantedAt: 0, readyAt: 0 });
  return plots;
}

function kitchen(v: unknown): Kitchen {
  const { stoves, jobs } = isRecord(v) ? v : {};
  const max = KITCHEN.freeStoves + KITCHEN.extraStoves.length;
  return {
    stoves: Number.isInteger(stoves) ? Math.min(max, Math.max(KITCHEN.freeStoves, stoves as number)) : KITCHEN.freeStoves,
    jobs: Array.isArray(jobs)
      ? (jobs.filter((j) => isRecord(j) && typeof j.dishId === 'string' && isCount(j.startedAt) && isCount(j.endsAt)) as Kitchen['jobs'])
      : [],
  };
}

function friends(v: unknown): Record<string, Friend> {
  if (!isRecord(v)) return {};
  return Object.fromEntries(
    Object.entries(v).flatMap(([id, f]) =>
      isRecord(f) && [f.points, f.giftDay, f.chatDay].every(isCount)
        ? [[id, { points: f.points as number, giftDay: f.giftDay as number, chatDay: f.chatDay as number, tastes: strings(f.tastes) }]]
        : [],
    ),
  );
}

function festivals(v: unknown): Record<string, FestivalEntry> {
  if (!isRecord(v)) return {};
  return Object.fromEntries(
    Object.entries(v).flatMap(([id, f]) =>
      isRecord(f) && isCount(f.edition) && isCount(f.gifts) && Array.isArray(f.lines) && f.lines.every(isLine) && Array.isArray(f.done)
        ? [[id, { edition: f.edition as number, gifts: f.gifts as number, lines: f.lines, done: f.lines.map((_, i) => (f.done as unknown[])[i] === true) }]]
        : [],
    ),
  );
}

function roads(v: unknown): SaveData['roads'] {
  const { level, upgradedAt } = isRecord(v) ? v : {};
  if (!Number.isInteger(level) || (level as number) < 2 || (level as number) > ROADS.length) return { level: 1, upgradedAt: 0 };
  return { level: level as number, upgradedAt: isCount(upgradedAt) ? (upgradedAt as number) : 0 };
}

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
    data = { ...data, version: 6, tutorial: played || caught || experienced ? 'done' : 'new' };
  }
  // v6 não tinha horta, cozinha nem despensa.
  if (data.version === 6) data = { ...data, version: 7, garden: [], kitchen: {}, pantry: {} };
  // Até a v7 cada enfeite tinha um lugar fixo e só podia haver um de cada.
  if (data.version === 7) {
    const spots: Record<string, object> = OLD_SPOTS;
    data = { ...data, version: 8, decorations: strings(data.decorations).filter((id) => Object.hasOwn(spots, id)).map((id) => ({ id, ...spots[id] })) };
  }
  // Até a v8 a ilha não tinha áreas novas.
  if (data.version === 8) data = { ...data, version: 9, areas: {} };
  // Até a v9 os moradores não faziam amizade.
  if (data.version === 9) data = { ...data, version: 10, friends: {} };
  // Até a v10 não havia festas, e só se pescava na costa rasa.
  if (data.version === 10) {
    const trip = data.expedition;
    data = { ...data, version: 11, festivals: {}, seas: [], sea: 'costa-rasa', expedition: isRecord(trip) ? { ...trip, region: 'costa-rasa' } : null };
  }
  // Até a v11 o sorteio da pesca não ficava no save.
  if (data.version === 11) data = { ...data, version: 12, seed: 0, casts: 0, line: null };
  // Até a v12 a ilha era menor e as estradas não melhoravam.
  let refund = 0;
  if (data.version === 12) {
    const { areas } = data;
    const open = AREAS.map((a) => a.id).filter((id) => isRecord(areas) && isCount(areas[id]));
    const moved = resettle(Array.isArray(data.decorations) ? data.decorations.filter(isDecoration) : [], open);
    refund = moved.coins;
    data = { ...data, version: SAVE_VERSION, roads: null, decorations: moved.decorations };
  }
  const seas = strings(data.seas).filter((id) => SEAS.some((s) => s.id === id));
  const { coins, gems, totalXp } = raw.player;
  if (data.version !== SAVE_VERSION || !isCount(coins) || !isCount(totalXp) || !isRecord(data.discovered)) return null;
  return {
    version: SAVE_VERSION,
    player: { coins: (coins as number) + refund, gems: isCount(gems) ? (gems as number) : 0, totalXp: totalXp as number },
    inventory: counts(raw.inventory),
    discovered: counts(data.discovered),
    expedition: isExpedition(data.expedition) ? data.expedition : null,
    buildings: Array.isArray(data.buildings) ? data.buildings.filter(isBuilding).map(building) : [],
    orders: Array.isArray(data.orders) ? data.orders.filter(isOrder) : [],
    orderSerial: isCount(data.orderSerial) ? (data.orderSerial as number) : 1,
    upgrades: isRecord(data.upgrades) ? counts(data.upgrades) : {},
    decorations: Array.isArray(data.decorations) ? data.decorations.filter(isDecoration).slice(0, DECORATING.max + AREAS.length * AREA_DECORATIONS) : [],
    claimedGoals: strings(data.claimedGoals),
    baits: isRecord(data.baits) ? counts(data.baits) : {},
    activeBait: typeof data.activeBait === 'string' ? data.activeBait : null,
    stats: { caught: 0, sold: 0, orders: 0, expeditions: 0, produced: 0, harvested: 0, cooked: 0, ...(isRecord(data.stats) ? counts(data.stats) : {}) },
    garden: garden(data.garden),
    kitchen: kitchen(data.kitchen),
    pantry: isRecord(data.pantry) ? counts(data.pantry) : {},
    areas: isRecord(data.areas) ? counts(data.areas) : {},
    roads: roads(data.roads),
    friends: friends(data.friends),
    festivals: festivals(data.festivals),
    seas,
    sea: seas.includes(data.sea as string) ? (data.sea as string) : 'costa-rasa',
    seed: isCount(data.seed) ? (data.seed as number) : 0,
    casts: isCount(data.casts) ? (data.casts as number) : 0,
    line: isFishingLine(data.line) ? data.line : null,
    tutorial: TUTORIAL_STATUS.includes(data.tutorial) ? (data.tutorial as TutorialStatus) : 'done',
  };
}
