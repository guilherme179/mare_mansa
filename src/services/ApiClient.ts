import type { ApiErrorCode } from '../../shared/api';

export type FailureCode = ApiErrorCode | 'offline' | 'server';

export class ApiFailure extends Error {
  constructor(readonly code: FailureCode) {
    super(code);
  }
}

/** Faz um pedido à API; tudo o que der errado vira `ApiFailure`. */
export type Transport = <T>(method: 'GET' | 'POST', path: string, body?: unknown) => Promise<T>;

export const httpTransport: Transport = async <T>(method: 'GET' | 'POST', path: string, body: unknown = {}): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      signal: AbortSignal.timeout(15_000),
      ...(method === 'POST' ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}),
    });
  } catch {
    throw new ApiFailure('offline');
  }
  // Uma hospedagem sem o servidor do jogo responde com a própria página de erro.
  if (!response.headers.get('content-type')?.includes('application/json')) throw new ApiFailure('offline');
  const reply = (await response.json().catch(() => ({}))) as T & { error?: FailureCode };
  if (!response.ok) throw new ApiFailure(reply.error ?? 'server');
  return reply;
};
