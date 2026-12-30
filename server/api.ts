/** As rotas da API, sem saber de HTTP: recebem um pedido simples e devolvem uma resposta simples. */
import { digest, type AccountState, type ApiErrorCode, type FriendInfo, type SyncReply, type SyncRequest, type Treat } from '../shared/api';
import type { SaveData } from '../shared/save';
import { INITIAL_SAVE } from '../src/config/game';
import { SOCIAL } from '../src/config/social';
import { dayOf } from '../src/gameplay/day';
import { replay, type Action } from '../src/gameplay/perform';
import { levelFromXp } from '../src/gameplay/progression';
import { openTreats, thankVisitor, visibleVillage } from '../src/gameplay/visits';
import { migrateSave } from '../src/services/migrate';
import type { Database, Query } from './db';
import { Limiter } from './limits';
import { checkSecret, cleanCode, hashSecret, newFriendCode, newRecovery, newToken, tokenKey } from './secrets';

export interface ApiRequest {
  method: string;
  /** Caminho depois de `/api`. */
  path: string;
  body: unknown;
  token: string | null;
  ip: string;
}

export interface ApiReply {
  status: number;
  body: unknown;
  /** Sessão nova; null apaga a que existe. */
  token?: string | null;
}

class ApiError extends Error {
  constructor(readonly status: number, readonly code: ApiErrorCode) {
    super(code);
  }
}

const MAX_ACTIONS = 500;
const HOUR = 3_600_000;
const nameKey = (name: string): string => name.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');

function asRecord(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new ApiError(400, 'bad-request');
  return body as Record<string, unknown>;
}

function readText(value: unknown): string {
  if (typeof value !== 'string') throw new ApiError(400, 'bad-request');
  return value;
}

function readName(value: unknown): string {
  const name = readText(value).normalize('NFKC').trim().replace(/\s+/g, ' ');
  if (name.length < SOCIAL.name.min || name.length > SOCIAL.name.max || !/^[\p{L}\p{N} _.-]+$/u.test(name)) throw new ApiError(400, 'bad-name');
  return name;
}

function readPassword(value: unknown): string {
  const password = readText(value);
  if (password.length < SOCIAL.password.min || password.length > SOCIAL.password.max) throw new ApiError(400, 'bad-password');
  return password;
}

function readActions(value: unknown): Action[] {
  if (!Array.isArray(value) || value.length > MAX_ACTIONS) throw new ApiError(400, 'bad-request');
  return value.map((raw) => {
    const { name, args, at } = asRecord(raw);
    if (typeof name !== 'string' || !Array.isArray(args) || args.length > 5 || !Number.isFinite(at)) throw new ApiError(400, 'bad-request');
    return { name, args, at: at as number };
  });
}

/** Progresso trazido de um aparelho sem conta. O servidor não tem como conferi-lo, só pôr em ordem. */
function importSave(raw: unknown, seed: number): SaveData {
  const save = migrateSave(raw) ?? structuredClone(INITIAL_SAVE);
  return { ...save, player: { ...save.player, coins: Math.min(save.player.coins, 1e8), totalXp: Math.min(save.player.totalXp, 1e8) }, seed: save.seed || seed };
}

export interface ApiOptions {
  now?: () => number;
  /** Tentativas de entrar, por nome e por aparelho, a cada 15 minutos. */
  attempts?: { name: number; ip: number };
}

export function createApi(db: Database, { now = Date.now, attempts = { name: 10, ip: 40 } }: ApiOptions = {}) {
  const byName = new Limiter(attempts.name, HOUR / 4);
  const byIp = new Limiter(attempts.ip, HOUR / 4);
  const signups = new Limiter(20, HOUR);
  const syncs = new Limiter(120, 60_000);

  interface Session {
    key: string;
    playerId: number;
    batch: number;
  }

  async function session(token: string | null): Promise<Session> {
    const [row] = token
      ? await db.query(`update sessions set seen_at = now() where token = $1 and seen_at > now() - interval '180 days' returning player_id, batch`, [tokenKey(token)])
      : [];
    if (!row) throw new ApiError(401, 'signed-out');
    const playerId = Number(row.player_id);
    if (!syncs.allow(String(playerId), now())) throw new ApiError(429, 'too-many');
    return { key: tokenKey(token!), playerId, batch: Number(row.batch) };
  }

  async function openSession(query: Query, playerId: number): Promise<string> {
    const token = newToken();
    await query('insert into sessions (token, player_id) values ($1, $2)', [tokenKey(token), playerId]);
    await query(`delete from sessions where player_id = $1 and seen_at < now() - interval '180 days'`, [playerId]);
    return token;
  }

  const treatsFor = async (query: Query, playerId: number): Promise<Treat[]> =>
    (await query('select p.name from treats t join players p on p.id = t.from_id where t.to_id = $1 and not t.opened order by t.id limit 100', [playerId])).map((r) => ({ from: String(r.name) }));

  async function account(query: Query, playerId: number, batch: number): Promise<AccountState> {
    const [row] = await query('select p.name, p.code, v.save, v.revision from players p join villages v on v.player_id = p.id where p.id = $1', [playerId]);
    if (!row) throw new ApiError(401, 'signed-out');
    const save = migrateSave(row.save);
    if (!save) throw new Error(`Save ilegível do jogador ${playerId}`);
    return { player: { name: String(row.name), code: String(row.code) }, save, revision: Number(row.revision), batch, now: now(), treats: await treatsFor(query, playerId) };
  }

  /** Muda a vila com a linha travada: dois aparelhos ao mesmo tempo entram em fila. */
  async function changeVillage(query: Query, playerId: number, change: (save: SaveData, clock: number) => { save: SaveData; clock?: number }): Promise<{ save: SaveData; revision: number }> {
    const [row] = await query('select save, revision, clock from villages where player_id = $1 for update', [playerId]);
    const before = row && migrateSave(row.save);
    if (!before) throw new ApiError(401, 'signed-out');
    const clock = Number(row.clock);
    const next = change(before, clock);
    if (next.save === before && (next.clock ?? clock) === clock) return { save: before, revision: Number(row.revision) };
    const revision = Number(row.revision) + 1;
    await query('update villages set save = $2, revision = $3, clock = $4, updated_at = now() where player_id = $1', [playerId, JSON.stringify(next.save), revision, next.clock ?? clock]);
    return { save: next.save, revision };
  }

  async function signUp(body: Record<string, unknown>, ip: string): Promise<ApiReply> {
    const [name, password] = [readName(body.name), readPassword(body.password)];
    if (!signups.allow(ip, now())) throw new ApiError(429, 'too-many');
    const recovery = newRecovery();
    const [passwordHash, recoveryHash] = await Promise.all([hashSecret(password), hashSecret(cleanCode(recovery))]);
    const save = importSave(body.save, 1 + Math.floor(Math.random() * 2 ** 31));
    return db.tx(async (query) => {
      const [player] = await query(
        'insert into players (name, name_key, password, recovery, code) values ($1, $2, $3, $4, $5) on conflict (name_key) do nothing returning id',
        [name, nameKey(name), passwordHash, recoveryHash, newFriendCode()],
      );
      if (!player) throw new ApiError(409, 'name-taken');
      const id = Number(player.id);
      await query('insert into villages (player_id, save, clock) values ($1, $2, $3)', [id, JSON.stringify(save), now()]);
      const token = await openSession(query, id);
      return { status: 201, token, body: { ...(await account(query, id, 0)), recovery } };
    });
  }

  async function logIn(body: Record<string, unknown>, ip: string): Promise<ApiReply> {
    const [key, password] = [nameKey(readText(body.name).trim()), readText(body.password).slice(0, 200)];
    if (!byIp.allow(ip, now()) || !byName.allow(key, now())) throw new ApiError(429, 'too-many');
    const [player] = await db.query('select id, password from players where name_key = $1', [key]);
    if (!(await checkSecret(password, player && String(player.password)))) throw new ApiError(403, 'wrong-login');
    byName.reset(key);
    const id = Number(player!.id);
    return db.tx(async (query) => ({ status: 200, token: await openSession(query, id), body: await account(query, id, 0) }));
  }

  /** Com o código de recuperação dá para escolher outra senha. As sessões abertas caem e o código muda. */
  async function recover(body: Record<string, unknown>, ip: string): Promise<ApiReply> {
    const [key, code, password] = [nameKey(readText(body.name).trim()), cleanCode(readText(body.recovery).slice(0, 100)), readPassword(body.password)];
    if (!byIp.allow(ip, now()) || !byName.allow(`r:${key}`, now())) throw new ApiError(429, 'too-many');
    const [player] = await db.query('select id, recovery from players where name_key = $1', [key]);
    if (!(await checkSecret(code, player && String(player.recovery)))) throw new ApiError(403, 'wrong-recovery');
    const id = Number(player!.id);
    const recovery = newRecovery();
    const [passwordHash, recoveryHash] = await Promise.all([hashSecret(password), hashSecret(cleanCode(recovery))]);
    return db.tx(async (query) => {
      // Dois pedidos com o mesmo código ao mesmo tempo: só o primeiro vale.
      const changed = await query('update players set password = $2, recovery = $3 where id = $1 and recovery = $4 returning id', [id, passwordHash, recoveryHash, player!.recovery]);
      if (!changed.length) throw new ApiError(403, 'wrong-recovery');
      await query('delete from sessions where player_id = $1', [id]);
      return { status: 200, token: await openSession(query, id), body: { ...(await account(query, id, 0)), recovery } };
    });
  }

  async function sync({ key, playerId }: Session, body: Record<string, unknown>): Promise<SyncReply> {
    const { batch, revision, check } = body as Partial<SyncRequest>;
    const actions = readActions(body.actions);
    if (!Number.isSafeInteger(batch) || batch! < 1 || batch! > 2 ** 31 - 1) throw new ApiError(400, 'bad-request');
    return db.tx(async (query) => {
      const serverNow = now();
      // A trava da vila vem antes de olhar o lote: um reenvio espera o original terminar.
      await query('select 1 from villages where player_id = $1 for update', [playerId]);
      const fresh = (await query('update sessions set batch = $2 where token = $1 and batch < $2 returning batch', [key, batch])).length > 0;
      const result = await changeVillage(query, playerId, (save, clock) => {
        if (!fresh) return { save };
        // O instante informado pelo aparelho só vale entre a última ação e agora: não dá para adiantar o relógio.
        let last = clock;
        let next = save;
        for (const action of actions) {
          last = Math.min(serverNow, Math.max(last, action.at));
          next = replay(next, { ...action, at: last });
        }
        return { save: next, clock: last };
      });
      const agreed = fresh && result.revision === Number(revision) + 1 && digest(result.save) === check;
      return { revision: result.revision, now: serverNow, ...(agreed ? {} : { save: result.save }), treats: await treatsFor(query, playerId) };
    });
  }

  const today = (): number => dayOf(now());

  async function friendRow(query: Query, playerId: number, friendId: number): Promise<{ friend: FriendInfo; save: SaveData }> {
    const [row] = Number.isSafeInteger(friendId) && friendId < 2 ** 31
      ? await query(
          `select p.id, p.name, v.save, exists(select 1 from treats t where t.to_id = p.id and t.from_id = $1 and t.day = $3) as treated
           from friendships f join players p on p.id = f.friend_id join villages v on v.player_id = p.id where f.player_id = $1 and f.friend_id = $2`,
          [playerId, friendId, today()],
        )
      : [];
    const save = row && migrateSave(row.save);
    if (!save) throw new ApiError(404, 'not-found');
    return { friend: { id: Number(row.id), name: String(row.name), level: levelFromXp(save.player.totalXp).level, canTreat: !row.treated }, save };
  }

  async function friends(query: Query, playerId: number): Promise<{ friends: FriendInfo[]; treatsLeft: number }> {
    const rows = await query(
      `select p.id, p.name, v.save->'player'->>'totalXp' as xp, exists(select 1 from treats t where t.to_id = p.id and t.from_id = $1 and t.day = $2) as treated
       from friendships f join players p on p.id = f.friend_id join villages v on v.player_id = p.id where f.player_id = $1 order by p.name_key`,
      [playerId, today()],
    );
    const [used] = await query('select count(*)::int as n from treats where from_id = $1 and day = $2', [playerId, today()]);
    return {
      friends: rows.map((r) => ({ id: Number(r.id), name: String(r.name), level: levelFromXp(Number(r.xp)).level, canTreat: !r.treated })),
      treatsLeft: Math.max(0, SOCIAL.treatsPerDay - Number(used!.n)),
    };
  }

  /** Quem passa o código quer ser encontrado: a amizade vale na hora para os dois. */
  async function addFriend(playerId: number, code: string): Promise<{ friends: FriendInfo[]; treatsLeft: number }> {
    if (!byIp.allow(`f:${playerId}`, now())) throw new ApiError(429, 'too-many');
    return db.tx(async (query) => {
      const [other] = await query('select id from players where code = $1', [cleanCode(code).slice(0, 20)]);
      if (!other) throw new ApiError(404, 'unknown-code');
      const friendId = Number(other.id);
      if (friendId === playerId) throw new ApiError(400, 'own-code');
      // Trava os dois na mesma ordem, para o limite valer mesmo com pedidos simultâneos.
      await query('select id from players where id in ($1, $2) order by id for update', [playerId, friendId]);
      for (const id of [playerId, friendId]) {
        const [row] = await query('select count(*)::int as n from friendships where player_id = $1 and friend_id not in ($1, $2, $3)', [id, playerId, friendId]);
        if (Number(row!.n) >= SOCIAL.friends) throw new ApiError(409, 'friends-full');
      }
      await query('insert into friendships (player_id, friend_id) values ($1, $2), ($2, $1) on conflict do nothing', [playerId, friendId]);
      return friends(query, playerId);
    });
  }

  async function leaveTreat(playerId: number, friendId: number) {
    return db.tx(async (query) => {
      await query('select 1 from villages where player_id = $1 for update', [playerId]);
      const { friend } = await friendRow(query, playerId, friendId);
      if (!friend.canTreat) throw new ApiError(409, 'already-treated');
      if (!(await friends(query, playerId)).treatsLeft) throw new ApiError(409, 'treats-over');
      await query('insert into treats (to_id, from_id, day) values ($1, $2, $3)', [friendId, playerId, today()]);
      let gained = { coins: 0, xp: 0 };
      const { save, revision } = await changeVillage(query, playerId, (before) => {
        const { save: next, coins, xp } = thankVisitor(before);
        gained = { coins, xp };
        return { save: next };
      });
      return { save, revision, now: now(), ...gained };
    });
  }

  async function openAll(playerId: number) {
    return db.tx(async (query) => {
      await query('select 1 from villages where player_id = $1 for update', [playerId]);
      const opened = await query('update treats set opened = true where to_id = $1 and not opened returning id', [playerId]);
      let coins = 0;
      const { save, revision } = await changeVillage(query, playerId, (before) => {
        if (!opened.length) return { save: before };
        const result = openTreats(before, opened.length);
        coins = result.coins;
        return { save: result.save };
      });
      return { save, revision, now: now(), coins };
    });
  }

  async function route({ method, path, body, token, ip }: ApiRequest): Promise<ApiReply> {
    const at = `${method} ${path}`;
    if (at === 'GET /health') return { status: 200, body: { ok: (await db.query('select 1 as ok')).length === 1 } };
    if (at === 'POST /signup') return signUp(asRecord(body), ip);
    if (at === 'POST /login') return logIn(asRecord(body), ip);
    if (at === 'POST /recover') return recover(asRecord(body), ip);
    if (at === 'POST /logout') {
      if (token) await db.query('delete from sessions where token = $1', [tokenKey(token)]);
      return { status: 200, body: {}, token: null };
    }
    const me = await session(token);
    const ok = (reply: unknown): ApiReply => ({ status: 200, body: reply });
    if (at === 'GET /me') return ok(await account(db.query, me.playerId, me.batch));
    if (at === 'POST /sync') return ok(await sync(me, asRecord(body)));
    if (at === 'POST /treats') return ok(await openAll(me.playerId));
    if (at === 'GET /friends') return ok(await friends(db.query, me.playerId));
    if (at === 'POST /friends') return ok(await addFriend(me.playerId, readText(asRecord(body).code)));
    if (at === 'POST /account/delete') {
      const key = `d:${me.playerId}`;
      if (!byName.allow(key, now())) throw new ApiError(429, 'too-many');
      const [player] = await db.query('select password from players where id = $1', [me.playerId]);
      if (!(await checkSecret(readText(asRecord(body).password).slice(0, 200), player && String(player.password)))) throw new ApiError(403, 'wrong-login');
      await db.query('delete from players where id = $1', [me.playerId]);
      return { status: 200, body: {}, token: null };
    }
    const [, id, what] = /^\/friends\/(\d{1,10})(?:\/(\w+))?$/.exec(path) ?? [];
    if (id && method === 'GET' && what === 'village') {
      const { friend, save } = await friendRow(db.query, me.playerId, Number(id));
      return ok({ friend, village: visibleVillage(save) });
    }
    if (id && method === 'POST' && what === 'treat') return ok(await leaveTreat(me.playerId, Number(id)));
    if (id && method === 'POST' && what === 'remove') {
      await friendRow(db.query, me.playerId, Number(id));
      await db.query('delete from friendships where (player_id = $1 and friend_id = $2) or (player_id = $2 and friend_id = $1)', [me.playerId, Number(id)]);
      return ok(await friends(db.query, me.playerId));
    }
    throw new ApiError(404, 'not-found');
  }

  return async (request: ApiRequest): Promise<ApiReply> => {
    try {
      return await route(request);
    } catch (error) {
      if (error instanceof ApiError) return { status: error.status, body: { error: error.code }, ...(error.status === 401 && request.token ? { token: null } : {}) };
      console.error(`Falha em ${request.method} ${request.path}:`, error);
      return { status: 500, body: { error: 'server' } };
    }
  };
}

export type Api = ReturnType<typeof createApi>;
