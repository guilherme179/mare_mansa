/**
 * Servidor do jogo: a API e os arquivos já montados, no mesmo endereço.
 * PORT (3000), DATABASE_URL (sem ela, usa um PostgreSQL embutido em `.data`), INSECURE_COOKIES=1 para testar sem HTTPS, TRUST_PROXY=1 atrás de um proxy.
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { createApi } from './api';
import { openEmbedded, openPostgres } from './db';
import { handleApi, serveFile } from './http';

const { PORT = '3000', DATABASE_URL, INSECURE_COOKIES, TRUST_PROXY, DATA_DIR = '.data/vila' } = process.env;
if (!DATABASE_URL) mkdirSync(DATA_DIR, { recursive: true });
const db = DATABASE_URL ? await openPostgres(DATABASE_URL) : await openEmbedded(DATA_DIR);
const api = createApi(db);
const options = { secure: INSECURE_COOKIES !== '1', trustProxy: TRUST_PROXY === '1' };
const root = resolve('dist');

const server = createServer((request, response) => {
  const path = (request.url ?? '/').split('?')[0]!;
  const done = path.startsWith('/api/') ? handleApi(api, request, response, path.slice(4), options) : serveFile(root, request, response, path);
  done.catch((error: unknown) => {
    console.error(error);
    if (!response.headersSent) response.writeHead(500);
    response.end();
  });
});
server.listen(Number(PORT), () => console.log(`Maré Mansa em http://localhost:${PORT} (${DATABASE_URL ? 'PostgreSQL' : 'banco embutido'})`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => void db.close().finally(() => process.exit(0))));
}
