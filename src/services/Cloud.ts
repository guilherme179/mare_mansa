/**
 * A vila de quem tem conta. O jogador nunca espera: cada ação vale na hora no aparelho, fica anotada
 * e segue em lotes para o servidor, que repete as mesmas regras. Sem internet, a lista espera.
 */
import { digest, type AccountState, type FriendInfo, type PlayerInfo, type SyncReply, type Treat, type VisitReply } from '../../shared/api';
import type { SaveData } from '../../shared/save';
import { setClock } from '../core/clock';
import type { Store } from '../core/Store';
import { replay, type Action } from '../gameplay/perform';
import { ApiFailure, type Transport } from './ApiClient';
import { migrateSave } from './migrate';

interface Stored {
  player: PlayerInfo;
  /** Última versão confirmada pelo servidor. */
  base: SaveData;
  revision: number;
  batch: number;
  /** Ações que o servidor ainda não confirmou; as `sent` primeiras já foram enviadas no lote atual. */
  pending: Action[];
  sent: number;
}

export type CloudStatus = 'guest' | 'saved' | 'saving' | 'offline' | 'signed-out';
export interface FriendList {
  friends: FriendInfo[];
  treatsLeft: number;
}
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Reply = { save?: SaveData; revision: number; now: number; treats?: Treat[] };

const CHUNK = 300;
const DELAY_MS = 1500;
const RETRY_MS = [4000, 10_000, 30_000, 60_000];

export class Cloud {
  private account: Stored | null = null;
  private store: Store<SaveData> | null = null;
  private listener: () => void = () => {};
  private timer: ReturnType<typeof setTimeout> | undefined;
  private failures = 0;
  /** Um pedido por vez: a ordem das ações é a ordem das respostas. */
  private queue: Promise<unknown> = Promise.resolve();
  /** Outra aba assumiu a vila: esta não anota nem envia mais nada. */
  private paused = false;
  status: CloudStatus = 'guest';
  treats: Treat[] = [];

  constructor(
    private readonly send: Transport,
    private readonly key: string,
    private readonly storage: () => StorageLike = () => window.localStorage,
  ) {
    this.account = this.read();
    if (this.account) this.status = 'saving';
  }

  get player(): PlayerInfo | null {
    return this.account?.player ?? null;
  }

  /** A vila guardada neste aparelho, já com o que ainda não foi enviado. */
  localSave(): SaveData | null {
    return this.account && this.account.pending.reduce(replay, this.account.base);
  }

  onChange(listener: () => void): void {
    this.listener = listener;
  }

  /** Começa a acompanhar o jogo. Com conta, confere a versão do servidor em segundo plano. */
  start(store: Store<SaveData>): Promise<void> {
    this.store = store;
    return this.account ? this.refresh() : Promise.resolve();
  }

  pause(): void {
    this.paused = true;
    clearTimeout(this.timer);
  }

  record(action: Action): void {
    if (!this.account || this.paused) return;
    this.account.pending.push(action);
    this.write();
    if (this.status === 'saved') this.set('saving');
    if (this.status !== 'signed-out' && !this.failures) this.schedule(DELAY_MS);
  }

  /** Envia o que falta. Resolve com true quando tudo foi confirmado. */
  flush(): Promise<boolean> {
    clearTimeout(this.timer);
    return this.enqueue(async () => {
      try {
        while (!this.paused && this.account?.pending.length) await this.sendBatch(this.account);
        this.recovered();
        return true;
      } catch (error) {
        this.failed(error);
        return false;
      }
    });
  }

  /** Busca a versão do servidor: outro aparelho pode ter jogado. */
  async refresh(): Promise<void> {
    await this.enqueue(async () => {
      const { account } = this;
      if (!account) return;
      try {
        const state = await this.send<AccountState>('GET', '/me');
        // O lote chegou, só a resposta se perdeu.
        if (account.sent && state.batch >= account.batch) account.pending.splice(0, account.sent);
        account.sent = 0;
        account.batch = Math.max(account.batch, state.batch);
        account.player = state.player;
        this.adopt(state);
        this.recovered();
      } catch (error) {
        this.failed(error);
      }
    });
    if (this.account?.pending.length && this.status === 'saving') await this.flush();
  }

  async signUp(name: string, password: string): Promise<{ recovery: string }> {
    const reply = await this.send<AccountState & { recovery: string }>('POST', '/signup', { name, password, save: this.store?.get() });
    this.enter(reply);
    return { recovery: reply.recovery };
  }

  async logIn(name: string, password: string): Promise<void> {
    this.enter(await this.send<AccountState>('POST', '/login', { name, password }));
  }

  async recover(name: string, recovery: string, password: string): Promise<{ recovery: string }> {
    const reply = await this.send<AccountState & { recovery: string }>('POST', '/recover', { name, recovery, password });
    this.enter(reply);
    return { recovery: reply.recovery };
  }

  /** Sai só depois de guardar tudo. */
  async logOut(): Promise<void> {
    if (this.status !== 'signed-out' && !(await this.flush())) throw new ApiFailure('offline');
    await this.send('POST', '/logout').catch(() => {});
    this.leave();
  }

  /** Apaga a conta no servidor. Quem chama decide o que fazer com a cópia local. */
  async deleteAccount(password: string): Promise<void> {
    await this.send('POST', '/account/delete', { password });
    this.leave();
  }

  friends = (): Promise<FriendList> => this.send('GET', '/friends');
  addFriend = (code: string): Promise<FriendList> => this.send('POST', '/friends', { code });
  removeFriend = (id: number): Promise<FriendList> => this.send('POST', `/friends/${id}/remove`);
  visit = (id: number): Promise<VisitReply> => this.send('GET', `/friends/${id}/village`);
  leaveTreat = (id: number): Promise<{ coins: number; xp: number }> => this.exchange(`/friends/${id}/treat`);

  async openTreats(): Promise<{ coins: number }> {
    const reply = await this.exchange<{ coins: number }>('/treats');
    this.treats = [];
    this.listener();
    return reply;
  }

  /** Pedido que muda a vila no servidor: primeiro envia o que falta, depois recebe a versão nova. */
  private async exchange<T>(path: string): Promise<T> {
    if (!(await this.flush())) throw new ApiFailure(this.status === 'signed-out' ? 'signed-out' : 'offline');
    return this.enqueue(async () => {
      const reply = await this.send<T & Reply>('POST', path);
      this.adopt(reply);
      return reply;
    });
  }

  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const result = this.queue.then(job);
    this.queue = result.catch(() => {});
    return result;
  }

  private async sendBatch(account: Stored): Promise<void> {
    // Um lote sem resposta é repetido igual, com o mesmo número.
    if (!account.sent) {
      account.sent = Math.min(CHUNK, account.pending.length);
      account.batch++;
      this.write();
    }
    const actions = account.pending.slice(0, account.sent);
    const expected = actions.reduce(replay, account.base);
    const reply = await this.send<SyncReply>('POST', '/sync', { batch: account.batch, revision: account.revision, check: digest(expected), actions });
    if (this.account !== account) return;
    account.pending.splice(0, account.sent);
    account.sent = 0;
    this.adopt({ ...reply, save: reply.save ?? expected });
  }

  /** A versão do servidor vale; por cima dela, o que ele ainda não viu. */
  private adopt({ save, revision, now: serverNow, treats }: Reply): void {
    const { account } = this;
    if (!account) return;
    setClock(serverNow);
    if (save) account.base = migrateSave(save) ?? account.base;
    account.revision = revision;
    if (treats) this.treats = treats;
    this.write();
    const next = this.localSave()!;
    if (this.store && digest(next) !== digest(this.store.get())) this.store.update(() => next);
  }

  private enter(state: AccountState): void {
    // Entrar de novo na mesma conta não perde o que estava na fila.
    const pending = this.account?.player.code === state.player.code ? this.account.pending : [];
    this.account = { player: state.player, base: state.save, revision: state.revision, batch: state.batch, pending, sent: 0 };
    this.failures = 0;
    this.adopt(state);
    this.set(pending.length ? 'saving' : 'saved');
    if (pending.length) this.schedule(0);
  }

  private leave(): void {
    clearTimeout(this.timer);
    this.account = null;
    this.treats = [];
    setClock(null);
    try {
      this.storage().removeItem(this.key);
    } catch {
      // Sem armazenamento, não há o que apagar.
    }
    this.set('guest');
  }

  private recovered(): void {
    this.failures = 0;
    this.set(this.account?.pending.length ? 'saving' : 'saved');
  }

  private failed(error: unknown): void {
    if (!(error instanceof ApiFailure)) console.error(error);
    if (error instanceof ApiFailure && error.code === 'signed-out') return this.set('signed-out');
    this.schedule(RETRY_MS[Math.min(this.failures++, RETRY_MS.length - 1)]!);
    this.set('offline');
  }

  private schedule(delay: number): void {
    clearTimeout(this.timer);
    if (this.paused) return;
    this.timer = setTimeout(() => void this.flush(), delay);
  }

  private set(status: CloudStatus): void {
    this.status = this.account ? status : 'guest';
    this.listener();
  }

  private read(): Stored | null {
    try {
      const raw = JSON.parse(this.storage().getItem(this.key) ?? 'null') as Stored | null;
      const base = raw && migrateSave(raw.base);
      return raw && base && Array.isArray(raw.pending) ? { ...raw, base } : null;
    } catch {
      return null;
    }
  }

  private write(): void {
    if (this.paused) return;
    try {
      this.storage().setItem(this.key, JSON.stringify(this.account));
    } catch (error) {
      console.warn('Não foi possível guardar a fila neste aparelho.', error);
    }
  }
}

/** Fecha a fila quando a página some e a retoma quando a internet volta. */
export function watchPage(cloud: Cloud): void {
  document.addEventListener('visibilitychange', () => {
    if (!cloud.player || cloud.status === 'signed-out') return;
    void (document.visibilityState === 'hidden' ? cloud.flush() : cloud.refresh());
  });
  window.addEventListener('online', () => void (cloud.player && cloud.flush()));
}

