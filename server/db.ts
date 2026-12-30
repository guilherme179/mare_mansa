/** Banco PostgreSQL: o `pg` em produção e o PGlite (o mesmo PostgreSQL, embutido) em desenvolvimento e nos testes. */
export type Row = Record<string, unknown>;
export type Query = (sql: string, params?: unknown[]) => Promise<Row[]>;

export interface Database {
  query: Query;
  /** Tudo ou nada: um erro desfaz o que já foi escrito. */
  tx<T>(run: (query: Query) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** Cada item é aplicado uma vez, em ordem. Nunca mude um que já foi publicado: acrescente outro. */
const MIGRATIONS = [
  `create table players (
     id serial primary key,
     name text not null,
     name_key text not null unique,
     password text not null,
     recovery text not null,
     code text not null unique,
     created_at timestamptz not null default now()
   );
   create table sessions (
     token text primary key,
     player_id integer not null references players(id) on delete cascade,
     batch integer not null default 0,
     seen_at timestamptz not null default now()
   );
   create index sessions_player on sessions(player_id);
   create table villages (
     player_id integer primary key references players(id) on delete cascade,
     -- json, e não jsonb: a ordem das chaves faz parte do resumo do save.
     save json not null,
     revision integer not null default 1,
     clock double precision not null,
     updated_at timestamptz not null default now()
   );
   create table friendships (
     player_id integer not null references players(id) on delete cascade,
     friend_id integer not null references players(id) on delete cascade,
     created_at timestamptz not null default now(),
     primary key (player_id, friend_id)
   );
   create table treats (
     id serial primary key,
     to_id integer not null references players(id) on delete cascade,
     from_id integer not null references players(id) on delete cascade,
     day integer not null,
     opened boolean not null default false,
     unique (to_id, from_id, day)
   );
   create index treats_from on treats(from_id, day);`,
];

async function migrate(db: Database): Promise<Database> {
  await db.tx(async (query) => {
    // Dois servidores subindo juntos esperam um pelo outro.
    await query('select pg_advisory_xact_lock(727274)');
    await query('create table if not exists migrations (id integer primary key)');
    const done = (await query('select id from migrations')).length;
    for (let i = done; i < MIGRATIONS.length; i++) {
      for (const statement of MIGRATIONS[i]!.replace(/--.*$/gm, '').split(';')) if (statement.trim()) await query(statement);
      await query('insert into migrations values ($1)', [i]);
    }
  });
  return db;
}

/** Sem pasta, tudo fica na memória e some ao fechar. */
export async function openEmbedded(folder?: string): Promise<Database> {
  const { PGlite } = await import('@electric-sql/pglite');
  const lite = await PGlite.create(folder);
  return migrate({
    query: async (sql, params) => (await lite.query<Row>(sql, params)).rows,
    tx: (run) => lite.transaction((t) => run(async (sql, params) => (await t.query<Row>(sql, params)).rows)) as never,
    close: () => lite.close(),
  });
}

export async function openPostgres(connectionString: string): Promise<Database> {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString, max: 10 });
  pool.on('error', (error) => console.error('Conexão ociosa com o banco caiu:', error.message));
  return migrate({
    query: async (sql, params) => (await pool.query(sql, params)).rows as Row[],
    async tx(run) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const result = await run(async (sql, params) => (await client.query(sql, params)).rows as Row[]);
        await client.query('commit');
        return result;
      } catch (error) {
        await client.query('rollback').catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  });
}
