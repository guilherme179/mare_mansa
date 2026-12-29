import { SAVE_VERSION, type Expedition, type SaveData } from '../../shared/save';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const counts = (v: Record<string, unknown>): Record<string, number> =>
  Object.fromEntries(Object.entries(v).filter(([, n]) => isCount(n))) as Record<string, number>;

const isExpedition = (v: unknown): v is Expedition =>
  isRecord(v) && typeof v.durationId === 'string' && [v.startedAt, v.endsAt, v.seed, v.level].every(isCount);

/** Converte um save armazenado para a versão atual; null se for irrecuperável. */
export function migrateSave(raw: unknown): SaveData | null {
  if (!isRecord(raw) || !isRecord(raw.player) || !isRecord(raw.inventory) || !Array.isArray(raw.buildings)) return null;
  // v1 não tinha coleção nem expedição.
  const data = raw.version === 1 ? { ...raw, version: SAVE_VERSION, discovered: {}, expedition: null } : raw;
  const { coins, gems, totalXp } = raw.player;
  if (data.version !== SAVE_VERSION || !isCount(coins) || !isCount(totalXp) || !isRecord(data.discovered)) return null;
  return {
    version: SAVE_VERSION,
    player: { coins: coins as number, gems: isCount(gems) ? (gems as number) : 0, totalXp: totalXp as number },
    inventory: counts(raw.inventory),
    discovered: counts(data.discovered),
    expedition: isExpedition(data.expedition) ? data.expedition : null,
    buildings: raw.buildings as SaveData['buildings'],
  };
}
