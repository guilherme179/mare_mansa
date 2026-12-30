import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApi, type Api } from '../server/api';
import { openEmbedded, type Database } from '../server/db';
import type { SaveData } from '../shared/save';
import { createDispatch, type Dispatch } from '../src/app/actions';
import { TEST_SAVE } from '../src/app/testSave';
import { now, setClock } from '../src/core/clock';
import { Store } from '../src/core/Store';
import { ApiFailure, type Transport } from '../src/services/ApiClient';
import { Cloud } from '../src/services/Cloud';

let db: Database;
let api: Api;
let serial = 0;

/** Um aparelho inteiro: armazenamento, sessão e rede que pode cair. */
class Device {
  readonly storage = new Map<string, string>();
  token: string | null = null;
  /** 'before': o pedido nem sai. 'after': o servidor recebe, mas a resposta se perde. */
  broken: 'before' | 'after' | null = null;
  cloud!: Cloud;
  store!: Store<SaveData>;
  dispatch!: Dispatch;

  constructor() {
    this.open();
  }

  readonly send: Transport = async <T>(method: 'GET' | 'POST', path: string, body: unknown = {}): Promise<T> => {
    if (this.broken === 'before') throw new ApiFailure('offline');
    const reply = await api({ method, path, body: JSON.parse(JSON.stringify(body)), token: this.token, ip: 'teste' });
    if (reply.token !== undefined) this.token = reply.token;
    if (this.broken === 'after') throw new ApiFailure('offline');
    if (reply.status >= 400) throw new ApiFailure((reply.body as { error: 'server' }).error);
    return JSON.parse(JSON.stringify(reply.body)) as T;
  };

  /** Abre (ou recarrega) a página. */
  open(): void {
    const { storage } = this;
    this.cloud = new Cloud(this.send, 'conta', () => ({ getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => void storage.set(k, v), removeItem: (k) => void storage.delete(k) }));
    this.store = new Store<SaveData>(this.cloud.localSave() ?? { ...TEST_SAVE, seed: 5 });
    this.dispatch = createDispatch(this.store, now, (a) => this.cloud.record(a));
  }

  get fish(): number {
    return this.store.get().inventory['sardinha:normal'] ?? 0;
  }

  sell(): void {
    this.dispatch('sell', 'sardinha:normal', 1);
  }

  async remote(): Promise<SaveData> {
    return (await this.send<{ save: SaveData }>('GET', '/me')).save;
  }
}

const signedUp = async (): Promise<Device> => {
  const device = new Device();
  await device.cloud.start(device.store);
  await device.cloud.signUp(`Aparelho ${++serial}`, 'marmansinho');
  return device;
};

beforeAll(async () => {
  db = await openEmbedded();
  api = createApi(db);
}, 60_000);
afterAll(() => db.close());
beforeEach(() => {
  setClock(null);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('vila com conta', () => {
  it('quem joga sem conta não fala com o servidor nem anota nada', async () => {
    const device = new Device();
    device.broken = 'before';
    await device.cloud.start(device.store);
    device.sell();
    expect(device.cloud.status).toBe('guest');
    expect(device.storage.size).toBe(0);
  });

  it('criar a conta leva a vila, e o que se faz depois chega ao servidor', async () => {
    const device = await signedUp();
    expect(device.cloud.player!.name).toMatch(/^Aparelho/);
    device.sell();
    device.dispatch('plant', 'tomate', 2);
    expect(device.cloud.status).toBe('saving');
    expect(await device.cloud.flush()).toBe(true);
    expect(device.cloud.status).toBe('saved');
    expect(await device.remote()).toEqual(device.store.get());
  });

  it('sem internet o jogo continua, e recarregar a página não perde nada', async () => {
    const device = await signedUp();
    device.broken = 'before';
    device.sell();
    expect(await device.cloud.flush()).toBe(false);
    device.sell();
    expect(device.cloud.status).toBe('offline');
    device.open();
    expect(device.fish).toBe(6);
    device.broken = null;
    await device.cloud.start(device.store);
    expect((await device.remote()).inventory['sardinha:normal']).toBe(6);
    expect(device.cloud.status).toBe('saved');
  });

  it('resposta perdida não faz a ação valer duas vezes', async () => {
    const device = await signedUp();
    device.sell();
    device.broken = 'after';
    expect(await device.cloud.flush()).toBe(false);
    device.sell();
    device.broken = null;
    expect(await device.cloud.flush()).toBe(true);
    expect(device.fish).toBe(6);
    expect((await device.remote()).inventory['sardinha:normal']).toBe(6);
    // O mesmo, mas recarregando a página no meio.
    device.sell();
    device.broken = 'after';
    await device.cloud.flush();
    device.broken = null;
    device.open();
    await device.cloud.start(device.store);
    expect(device.fish).toBe(5);
    expect((await device.remote()).inventory['sardinha:normal']).toBe(5);
  });

  it('dois aparelhos na mesma conta terminam com a mesma vila', async () => {
    const one = await signedUp();
    const two = new Device();
    await two.cloud.start(two.store);
    await two.cloud.logIn(one.cloud.player!.name, 'marmansinho');
    one.sell();
    two.sell();
    await one.cloud.flush();
    await two.cloud.flush();
    await one.cloud.refresh();
    expect([one.fish, two.fish]).toEqual([6, 6]);
  });

  it('uma fila comprida vai em partes', async () => {
    const device = await signedUp();
    for (let i = 0; i < 700; i++) device.dispatch('chooseSea', 'costa-rasa');
    // Escolher o mesmo mar não muda nada: usa enfeites, que mudam sempre.
    for (let i = 0; i < 350; i++) {
      device.dispatch('placeDecoration', 'pot', { u: -4, v: -19, rotation: 0 });
      device.dispatch('returnDecoration', 0);
    }
    expect(await device.cloud.flush()).toBe(true);
    expect(await device.remote()).toEqual(device.store.get());
  });

  it('sessão encerrada avisa, e entrar de novo aproveita a fila', async () => {
    const device = await signedUp();
    const { name } = device.cloud.player!;
    device.token = 'vencida';
    device.sell();
    expect(await device.cloud.flush()).toBe(false);
    expect(device.cloud.status).toBe('signed-out');
    await device.cloud.logIn(name, 'marmansinho');
    expect(await device.cloud.flush()).toBe(true);
    expect((await device.remote()).inventory['sardinha:normal']).toBe(7);
  });

  it('agrado: quem deixa e quem recebe ganham, sem perder o que estava na fila', async () => {
    const [ana, bia] = [await signedUp(), await signedUp()];
    const { friends } = await ana.cloud.addFriend(bia.cloud.player!.code);
    ana.sell();
    const coins = ana.store.get().player.coins;
    const thanks = await ana.cloud.leaveTreat(friends[0]!.id);
    expect(ana.store.get().player.coins).toBe(coins + thanks.coins);
    expect(ana.fish).toBe(7);
    await bia.cloud.refresh();
    expect(bia.cloud.treats).toEqual([{ from: ana.cloud.player!.name }]);
    bia.sell();
    const before = bia.store.get().player.coins;
    const { coins: gift } = await bia.cloud.openTreats();
    expect(bia.store.get().player.coins).toBe(before + gift);
    expect(bia.cloud.treats).toEqual([]);
  });

  it('sair guarda tudo antes; sem internet, não sai', async () => {
    const device = await signedUp();
    device.sell();
    device.broken = 'before';
    await expect(device.cloud.logOut()).rejects.toMatchObject({ code: 'offline' });
    expect(device.cloud.player).not.toBeNull();
    device.broken = null;
    await device.cloud.logOut();
    expect(device.cloud.status).toBe('guest');
    expect(device.storage.size).toBe(0);
  });
});
