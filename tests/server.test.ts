import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApi, type Api } from '../server/api';
import { openEmbedded, type Database } from '../server/db';
import { handleApi, serveFile } from '../server/http';
import { checkSecret, hashSecret } from '../server/secrets';
import { digest, type AccountState, type SyncReply } from '../shared/api';
import type { SaveData } from '../shared/save';
import { TEST_SAVE } from '../src/app/testSave';
import { SOCIAL } from '../src/config/social';
import { villageTime } from '../src/gameplay/day';
import { replay, type Action } from '../src/gameplay/perform';

const NOON = villageTime(2027, 9, 1, 12);
const MINUTE = 60_000;
let time = NOON;
let db: Database;
let api: Api;
let serial = 0;

const call = async <T = Record<string, unknown>>(method: string, path: string, token: string | null, body: unknown = {}, ip = '10.0.0.1') => {
  const reply = await api({ method, path, body, token, ip });
  return { ...reply, body: reply.body as T };
};
const signUp = async (save: unknown = TEST_SAVE, name = `Vila ${++serial}`) => {
  const reply = await call<AccountState & { recovery: string }>('POST', '/signup', null, { name, password: 'marmansinho', save }, `10.1.0.${serial}`);
  expect(reply.status, JSON.stringify(reply.body)).toBe(201);
  return { ...reply.body, name, token: reply.token! };
};
/** O que o navegador faria: aplica na hora e manda o lote. */
const sync = (token: string, state: { save: SaveData; revision: number }, batch: number, actions: Action[]) =>
  call<SyncReply>('POST', '/sync', token, { batch, revision: state.revision, check: digest(actions.reduce(replay, state.save)), actions });

beforeAll(async () => {
  db = await openEmbedded();
  api = createApi(db, { now: () => time, attempts: { name: 5, ip: 1000 } });
}, 60_000);
afterAll(() => db.close());

describe('conta', () => {
  it('cria com o progresso do aparelho, entra e sai', async () => {
    const me = await signUp();
    expect(me.save).toMatchObject({ player: TEST_SAVE.player, inventory: TEST_SAVE.inventory });
    expect(me.save.seed).toBeGreaterThan(0);
    expect(me.player.code).toMatch(/^[A-Z0-9]{8}$/);
    const again = await call<AccountState>('POST', '/login', null, { name: `  ${me.name.toUpperCase()} `, password: 'marmansinho' });
    expect(again.body.save).toEqual(me.save);
    expect((await call('GET', '/me', again.token!)).status).toBe(200);
    expect((await call('POST', '/logout', again.token!)).token).toBeNull();
    expect((await call('GET', '/me', again.token!)).body).toEqual({ error: 'signed-out' });
    // A outra sessão continua.
    expect((await call('GET', '/me', me.token)).status).toBe(200);
  });

  it('recusa nome repetido, nome estranho e senha curta', async () => {
    const { name } = await signUp();
    const tryName = (n: unknown, password: unknown = 'marmansinho') => call('POST', '/signup', null, { name: n, password });
    expect((await tryName(name.toLowerCase())).body).toEqual({ error: 'name-taken' });
    for (const bad of ['a', 'x'.repeat(21), '<b>oi</b>', 'a\nb"c']) expect((await tryName(bad)).body, bad).toEqual({ error: 'bad-name' });
    expect((await tryName('Vila boa', 'curta')).body).toEqual({ error: 'bad-password' });
    expect((await tryName(12)).body).toEqual({ error: 'bad-request' });
    expect((await call('POST', '/signup', null, null)).status).toBe(400);
  });

  it('senha errada e conta que não existe dão a mesma resposta, e insistir trava', async () => {
    const { name } = await signUp();
    const wrong = await call('POST', '/login', null, { name, password: 'errada-mesmo' });
    const nobody = await call('POST', '/login', null, { name: 'ninguém aqui', password: 'errada-mesmo' });
    expect(wrong).toEqual(nobody);
    for (let i = 0; i < 4; i++) await call('POST', '/login', null, { name, password: 'errada-mesmo' });
    expect((await call('POST', '/login', null, { name, password: 'marmansinho' })).body).toEqual({ error: 'too-many' });
    time += 16 * MINUTE;
    expect((await call('POST', '/login', null, { name, password: 'marmansinho' })).status).toBe(200);
  });

  it('o código de recuperação troca a senha uma vez e derruba as sessões', async () => {
    const me = await signUp();
    const recover = (recovery: string) => call<AccountState & { recovery: string }>('POST', '/recover', null, { name: me.name, recovery, password: 'outra-senha-boa' });
    expect((await recover('AAAAA BBBBB CCCCC DDDDD')).body).toEqual({ error: 'wrong-recovery' });
    const done = await recover(me.recovery.toLowerCase().replaceAll(' ', '-'));
    expect(done.status).toBe(200);
    expect(done.body.recovery).not.toBe(me.recovery);
    expect((await call('GET', '/me', me.token)).status).toBe(401);
    expect((await recover(me.recovery)).status).toBe(403);
    expect((await call('POST', '/login', null, { name: me.name, password: 'outra-senha-boa' })).status).toBe(200);
  });

  it('nada secreto fica legível no banco', async () => {
    const me = await signUp();
    const dump = JSON.stringify([await db.query('select * from players'), await db.query('select * from sessions')]);
    for (const secret of ['marmansinho', me.token, me.recovery, me.recovery.replaceAll(' ', '')]) expect(dump.includes(secret)).toBe(false);
    const hash = await hashSecret('abc');
    expect(await checkSecret('abc', hash)).toBe(true);
    expect(await checkSecret('abd', hash)).toBe(false);
    expect(await checkSecret('', undefined)).toBe(false);
  });

  it('apagar a conta pede a senha e leva tudo embora', async () => {
    const me = await signUp();
    expect((await call('POST', '/account/delete', me.token, { password: 'errada-mesmo' })).status).toBe(403);
    expect((await call('POST', '/account/delete', me.token, { password: 'marmansinho' })).status).toBe(200);
    expect((await call('POST', '/login', null, { name: me.name, password: 'marmansinho' })).status).toBe(403);
    expect(await db.query('select 1 from players where name = $1', [me.name])).toEqual([]);
  });

  it('save quebrado vira vila nova, sem derrubar o cadastro', async () => {
    expect((await signUp({ player: 'x' })).save.player.coins).toBe(250);
    expect((await signUp(null)).save.tutorial).toBe('new');
  });
});

describe('sincronização', () => {
  const sell = (at: number): Action => ({ name: 'sell', args: ['sardinha:normal', 1], at });

  it('quando os dois lados concordam, o save nem volta', async () => {
    const me = await signUp();
    const reply = await sync(me.token, me, 1, [sell(time), { name: 'plant', args: ['tomate', 2], at: time }]);
    expect(reply.body).toEqual({ revision: 2, now: time, treats: [] });
    const { body } = await call<AccountState>('GET', '/me', me.token);
    expect(body.save.inventory['sardinha:normal']).toBe(7);
    expect(body.batch).toBe(1);
  });

  it('um lote reenviado não vale duas vezes', async () => {
    const me = await signUp();
    await sync(me.token, me, 1, [sell(time)]);
    const again = await sync(me.token, me, 1, [sell(time)]);
    expect(again.body.save!.inventory['sardinha:normal']).toBe(7);
    expect(again.body.revision).toBe(2);
    const both = await Promise.all([sync(me.token, me, 2, [sell(time)]), sync(me.token, me, 2, [sell(time)])]);
    expect(both.map((r) => r.status)).toEqual([200, 200]);
    expect((await call<AccountState>('GET', '/me', me.token)).body.save.inventory['sardinha:normal']).toBe(6);
  });

  it('o relógio adiantado do aparelho não faz o tempo passar', async () => {
    const me = await signUp();
    const cheat = await sync(me.token, me, 1, [
      { name: 'startExpedition', args: ['longa'], at: time },
      { name: 'collectExpedition', args: [], at: time + 10 * 3_600_000 },
    ]);
    expect(cheat.body.save!.expedition).not.toBeNull();
    expect(cheat.body.save!.stats.expeditions).toBe(0);
  });

  it('nem volta: ações antigas entram depois da última', async () => {
    const me = await signUp();
    await sync(me.token, me, 1, [{ name: 'plant', args: ['tomate', 1], at: time }]);
    const late = await sync(me.token, me, 2, [{ name: 'plant', args: ['tomate', 1], at: time - 5 * 3_600_000 }]);
    expect(late.body.save!.garden.filter((p) => p.cropId).every((p) => p.plantedAt >= time)).toBe(true);
  });

  it('quem ficou sem internet recebe o tempo que passou de verdade', async () => {
    const me = await signUp();
    const start = time;
    time += 3 * 3_600_000;
    const reply = await sync(me.token, me, 1, [
      { name: 'startExpedition', args: ['longa'], at: start + MINUTE },
      { name: 'collectExpedition', args: [], at: time - MINUTE },
    ]);
    expect(reply.body.save).toBeUndefined();
    expect((await call<AccountState>('GET', '/me', me.token)).body.save.stats.expeditions).toBe(1);
  });

  it('dois aparelhos somam, e o atrasado recebe a vila certa', async () => {
    const me = await signUp();
    const other = await call<AccountState>('POST', '/login', null, { name: me.name, password: 'marmansinho' });
    await sync(me.token, me, 1, [sell(time)]);
    const reply = await sync(other.token!, other.body, 1, [sell(time)]);
    expect(reply.body.save!.inventory['sardinha:normal']).toBe(6);
  });

  it('peixe inventado, moeda inventada e lote malformado não passam', async () => {
    const me = await signUp();
    const fake = await sync(me.token, me, 1, [{ name: 'land', args: ['excelente'], at: time }, { name: 'cast', args: [], at: time }, { name: 'land', args: ['excelente'], at: time }]);
    expect((fake.body.save ?? me.save).stats.caught).toBe(0);
    for (const body of [{}, { batch: 2 }, { batch: 2, actions: 'x' }, { batch: 2, actions: [{ name: 1, args: [], at: 0 }] }, { batch: -1, actions: [] }, { batch: 2, actions: [{ name: 'sell', args: [], at: 'agora' }] }]) {
      expect((await call('POST', '/sync', me.token, body)).status, JSON.stringify(body)).toBe(400);
    }
    expect((await call('POST', '/sync', 'inventado', { batch: 1, actions: [] })).status).toBe(401);
  });
});

describe('amigos', () => {
  const befriend = async () => {
    const [ana, bia] = [await signUp(), await signUp()];
    const { body } = await call<{ friends: { id: number; name: string; level: number; canTreat: boolean }[]; treatsLeft: number }>('POST', '/friends', ana.token, { code: ` ${bia.player.code.toLowerCase()} ` });
    return { ana, bia, friend: body.friends[0]!, list: body };
  };

  it('o código liga as duas vilas na hora', async () => {
    const { ana, bia, friend, list } = await befriend();
    expect(friend).toMatchObject({ name: bia.name, level: 8, canTreat: true });
    expect(list.treatsLeft).toBe(SOCIAL.treatsPerDay);
    expect((await call('GET', '/friends', bia.token)).body).toMatchObject({ friends: [{ name: ana.name }] });
    expect((await call('POST', '/friends', ana.token, { code: ana.player.code })).body).toEqual({ error: 'own-code' });
    expect((await call('POST', '/friends', ana.token, { code: 'ZZZZZZZZ' })).body).toEqual({ error: 'unknown-code' });
  });

  it('a visita mostra a vila e esconde o resto', async () => {
    const { ana, friend } = await befriend();
    const { body } = await call<{ village: SaveData }>('GET', `/friends/${friend.id}/village`, ana.token);
    expect(body.village.player).toEqual({ coins: 0, gems: 0, totalXp: TEST_SAVE.player.totalXp });
    expect(body.village).toMatchObject({ inventory: {}, orders: [], seed: 0, line: null });
    const stranger = await signUp();
    expect((await call('GET', `/friends/${friend.id}/village`, stranger.token)).status).toBe(404);
    expect((await call('GET', '/friends/99999999999/village', ana.token)).status).toBe(404);
  });

  it('um agrado por dia para cada vila, bom para os dois lados', async () => {
    const { ana, bia, friend } = await befriend();
    const treat = () => call<AccountState & { coins: number; xp: number }>('POST', `/friends/${friend.id}/treat`, ana.token);
    const first = await treat();
    expect(first.body.coins).toBe(SOCIAL.visitor.coins + SOCIAL.visitor.coinsPerLevel * 8);
    expect(first.body.save.player.coins).toBe(5000 + first.body.coins);
    expect((await treat()).body).toEqual({ error: 'already-treated' });
    expect((await call<AccountState>('GET', '/me', bia.token)).body.treats).toEqual([{ from: ana.name }]);
    const opened = await call<{ coins: number; save: SaveData }>('POST', '/treats', bia.token);
    expect(opened.body.coins).toBe(SOCIAL.treat.coins + SOCIAL.treat.coinsPerLevel * 8);
    expect(opened.body.save.player.coins).toBe(5000 + opened.body.coins);
    expect((await call('POST', '/treats', bia.token)).body).toMatchObject({ coins: 0 });
    time += 24 * 3_600_000;
    expect((await treat()).status).toBe(200);
  });

  it('há um limite de agrados por dia, mesmo pedindo tudo junto', async () => {
    const ana = await signUp();
    const ids: number[] = [];
    for (let i = 0; i <= SOCIAL.treatsPerDay; i++) {
      const other = await signUp();
      const { body } = await call<{ friends: { id: number; name: string }[] }>('POST', '/friends', ana.token, { code: other.player.code });
      ids.push(body.friends.find((f) => f.name === other.name)!.id);
    }
    const replies = await Promise.all(ids.map((id) => call('POST', `/friends/${id}/treat`, ana.token)));
    expect(replies.filter((r) => r.status === 200)).toHaveLength(SOCIAL.treatsPerDay);
    expect(replies.find((r) => r.status !== 200)!.body).toEqual({ error: 'treats-over' });
  });

  it('desfazer a amizade vale para os dois', async () => {
    const { ana, bia, friend } = await befriend();
    expect((await call('POST', `/friends/${friend.id}/remove`, ana.token)).body).toMatchObject({ friends: [] });
    expect((await call('GET', '/friends', bia.token)).body).toMatchObject({ friends: [] });
  });
});

describe('HTTP', () => {
  let server: Server;
  let base = '';
  beforeAll(async () => {
    server = createServer((request, response) => {
      const path = (request.url ?? '/').split('?')[0]!;
      void (path.startsWith('/api/') ? handleApi(api, request, response, path.slice(4), { secure: true, trustProxy: false }) : serveFile('public', request, response, path));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => new Promise((resolve) => server.close(resolve)));
  const post = (path: string, body: string, headers: Record<string, string> = {}) => fetch(`${base}/api${path}`, { method: 'POST', body, headers: { 'content-type': 'application/json', ...headers } });

  it('a sessão vai em um cookie que a página não lê', async () => {
    const reply = await post('/signup', JSON.stringify({ name: 'Vila do cookie', password: 'marmansinho' }));
    const cookie = reply.headers.get('set-cookie')!;
    expect(cookie).toMatch(/HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/);
    const me = await fetch(`${base}/api/me`, { headers: { cookie: cookie.split(';')[0]! } });
    expect(await me.json()).toMatchObject({ player: { name: 'Vila do cookie' } });
    expect((await fetch(`${base}/api/me`)).status).toBe(401);
  });

  it('recusa outro site, outro formato, corpo enorme e JSON quebrado', async () => {
    expect((await post('/login', '{}', { origin: 'https://outro.exemplo' })).status).toBe(403);
    expect((await post('/login', '{}', { 'content-type': 'text/plain' })).status).toBe(403);
    expect((await post('/login', `"${'x'.repeat(1_100_000)}"`)).status).toBe(413);
    expect((await post('/login', '{')).status).toBe(400);
    expect((await fetch(`${base}/api/nada`)).status).toBe(401);
  });

  it('só entrega arquivos da pasta do jogo', async () => {
    for (const path of ['/..%2fpackage.json', '/%2e%2e/package.json', '/..%5cpackage.json', '/nada.txt', '/%00', '/C:/Windows/win.ini']) expect((await fetch(base + path)).status, path).toBe(404);
    expect((await fetch(`${base}/%`)).status).toBe(400);
  });
});
