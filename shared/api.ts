/** Contrato entre o navegador e a API. Sem dependências de DOM, Three.js ou Node. */
import type { SaveData } from './save';

export interface PlayerInfo {
  name: string;
  /** Código que se passa a um amigo para ele encontrar a vila. */
  code: string;
}

/** Um agrado deixado por um amigo durante uma visita. */
export interface Treat {
  from: string;
}

/** Situação da conta: a versão do servidor é a que vale. */
export interface AccountState {
  player: PlayerInfo;
  save: SaveData;
  /** Sobe a cada mudança gravada. */
  revision: number;
  /** Último lote de ações deste aparelho que já foi aplicado. */
  batch: number;
  /** Relógio do servidor, em ms. */
  now: number;
  treats: Treat[];
}

/** Ações feitas no aparelho, na ordem. O número do lote evita aplicar duas vezes. */
export interface SyncRequest {
  batch: number;
  revision: number;
  /** Resumo do save esperado: se bater, o servidor nem precisa mandar o dele de volta. */
  check: string;
  actions: { name: string; args: unknown[]; at: number }[];
}

export interface SyncReply {
  revision: number;
  now: number;
  /** Só vem quando difere do que o aparelho calculou. */
  save?: SaveData;
  treats: Treat[];
}

export interface FriendInfo {
  id: number;
  name: string;
  level: number;
  /** Ainda dá para deixar um agrado hoje. */
  canTreat: boolean;
}

export interface VisitReply {
  friend: FriendInfo;
  /** Só o que se vê da vila: sem moedas, estoque ou pedidos. */
  village: SaveData;
}

export type ApiErrorCode =
  | 'bad-request' | 'signed-out' | 'not-found' | 'too-many' | 'too-big'
  | 'name-taken' | 'bad-name' | 'bad-password' | 'wrong-login' | 'wrong-recovery'
  | 'own-code' | 'unknown-code' | 'friends-full' | 'already-treated' | 'treats-over';

/** Resumo curto (FNV-1a) de um save, para comparar sem mandar tudo pela rede. */
export function digest(save: SaveData): string {
  const text = JSON.stringify(save);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return `${(hash >>> 0).toString(36)}.${text.length}`;
}
