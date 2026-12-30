/** Em desenvolvimento a API mora no próprio Vite: `npm run dev` basta. O banco só abre no primeiro uso. */
import { mkdirSync } from 'node:fs';
import type { Plugin, ViteDevServer } from 'vite';
import type { Database } from './db';

export function gameApi(): Plugin {
  let db: Promise<Database> | null = null;
  const open = (vite: ViteDevServer): Promise<Database> =>
    (db ??= vite.ssrLoadModule('/server/db.ts').then((m) => {
      const { openEmbedded } = m as typeof import('./db');
      // Os testes de fumaça usam um banco que some no final.
      if (process.env.MARE_DB === 'memoria') return openEmbedded();
      mkdirSync('.data/dev', { recursive: true });
      return openEmbedded('.data/dev');
    }));
  return {
    name: 'mare-mansa-api',
    apply: 'serve',
    configureServer(vite) {
      let api: Promise<import('./api').Api> | null = null;
      vite.middlewares.use('/api', (request, response, next) => {
        const path = (request.url ?? '/').split('?')[0]!;
        (async () => {
          const { handleApi } = (await vite.ssrLoadModule('/server/http.ts')) as typeof import('./http');
          api ??= (async () => ((await vite.ssrLoadModule('/server/api.ts')) as typeof import('./api')).createApi(await open(vite)))();
          await handleApi(await api, request, response, path, { secure: false, trustProxy: false });
        })().catch(next);
      });
      vite.httpServer?.once('close', () => void db?.then((d) => d.close()));
    },
  };
}
