/** Ponte entre o HTTP do Node e as rotas, mais os arquivos do jogo em produção. */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import type { Api } from './api';

const COOKIE = 'mare_sessao';
const MAX_BODY = 1_000_000;

export interface HttpOptions {
  /** Só envia a sessão por HTTPS. */
  secure: boolean;
  /** Atrás de um proxy de confiança, que informa o endereço de quem pediu. */
  trustProxy: boolean;
}

function readBody(request: IncomingMessage): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const parts: Buffer[] = [];
    let size = 0;
    request.on('data', (part: Buffer) => {
      size += part.length;
      if (size <= MAX_BODY) parts.push(part);
    });
    request.on('end', () => resolve(size > MAX_BODY ? null : Buffer.concat(parts).toString('utf8')));
    request.on('error', reject);
  });
}

const cookieOf = (request: IncomingMessage): string | null =>
  (request.headers.cookie ?? '').split(';').map((c) => c.trim().split('=')).find(([name]) => name === COOKIE)?.[1] || null;

/** Um pedido que muda algo precisa vir da própria página do jogo. */
function sameOrigin(request: IncomingMessage): boolean {
  const { origin, host } = request.headers;
  if (!origin) return request.headers['sec-fetch-site'] !== 'cross-site';
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function handleApi(api: Api, request: IncomingMessage, response: ServerResponse, path: string, { secure, trustProxy }: HttpOptions): Promise<void> {
  const send = (status: number, body: unknown, headers: Record<string, string> = {}): void => {
    response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers });
    response.end(JSON.stringify(body));
  };
  const method = request.method ?? 'GET';
  let body: unknown = null;
  if (method !== 'GET') {
    if (method !== 'POST') return send(405, { error: 'bad-request' });
    const raw = await readBody(request);
    if (raw === null) return send(413, { error: 'too-big' });
    if (!sameOrigin(request) || !request.headers['content-type']?.startsWith('application/json')) return send(403, { error: 'bad-request' });
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      return send(400, { error: 'bad-request' });
    }
  }
  const forwarded = trustProxy ? String(request.headers['x-forwarded-for'] ?? '').split(',').at(-1)!.trim() : '';
  const reply = await api({ method, path, body, token: cookieOf(request), ip: forwarded || request.socket.remoteAddress || '' });
  const { token } = reply;
  const cookie: Record<string, string> = token === undefined ? {} : { 'set-cookie': `${COOKIE}=${token ?? ''}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=${token ? 180 * 86_400 : 0}${secure ? '; Secure' : ''}` };
  send(reply.status, reply.body, cookie);
}

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

/** Entrega um arquivo de dentro da pasta do jogo, e de nenhum outro lugar. */
export async function serveFile(root: string, request: IncomingMessage, response: ServerResponse, path: string): Promise<void> {
  const refuse = (status: number): void => void response.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' }).end(status === 404 ? 'Não encontrado' : 'Pedido inválido');
  if (request.method !== 'GET' && request.method !== 'HEAD') return refuse(405);
  let name: string;
  try {
    name = decodeURIComponent(path);
  } catch {
    return refuse(400);
  }
  const file = normalize(join(root, name === '/' ? 'index.html' : name));
  if (name.includes('\0') || !file.startsWith(normalize(root) + sep)) return refuse(404);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return refuse(404);
  const headers = {
    'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': info.size,
    // Os arquivos de `assets` têm o resumo do conteúdo no nome: nunca mudam.
    'cache-control': name.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'same-origin',
    'x-frame-options': 'DENY',
  };
  response.writeHead(200, headers);
  if (request.method === 'HEAD') return void response.end();
  createReadStream(file).on('error', () => response.destroy()).pipe(response);
}
