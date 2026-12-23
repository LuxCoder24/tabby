import { env } from 'cloudflare:workers';
import { Client } from 'pg';

// Supabase signs its database certificate with a private CA. Workers can only
// trust public CAs on a direct socket, so production connects through Hyperdrive,
// which is configured with the Supabase CA. TABBY_DATABASE_URL covers local use.
function connectionString() {
  const url = env.HYPERDRIVE?.connectionString ?? env.TABBY_DATABASE_URL;
  if (!url) throw new Error('Missing Tabby database configuration');
  return url;
}

// Errors can carry connection details or row values. Log only a category.
function failureKind(error: unknown) {
  if (!(error instanceof Error)) return 'unknown';
  if ('code' in error && error.code) return String(error.code);
  if (/certificate|TLS/i.test(error.message)) return 'tls';
  if (/timeout/i.test(error.message)) return 'timeout';
  if (/connect|terminated|closed|network/i.test(error.message)) return 'connection';
  return 'unknown';
}

async function withClient<T>(run: (client: Client) => Promise<T>) {
  const client = new Client({
    connectionString: connectionString(),
    connectionTimeoutMillis: 5000,
    query_timeout: 8000,
  });
  try {
    await client.connect();
    return await run(client);
  } catch (error) {
    console.error('Tabby database request failed', failureKind(error));
    throw error;
  } finally {
    await client.end().catch(() => {});
  }
}

type Parameter = string | number | null | undefined;

class Statement {
  constructor(private readonly sql: string, private readonly params: Parameter[] = []) {}

  bind(...params: Parameter[]) {
    return new Statement(this.sql, params);
  }

  execute(client: Client) {
    let index = 0;
    const sql = this.sql.replace(/\?/g, () => '$' + ++index);
    return client.query(sql, this.params);
  }

  async all<T>() {
    const result = await withClient(client => this.execute(client));
    return { results: result.rows as T[] };
  }

  async first<T>() {
    const result = await this.all<T>();
    return result.results[0] ?? null;
  }

  async run() {
    const result = await withClient(client => this.execute(client));
    return { meta: { changes: result.rowCount ?? 0 } };
  }
}

export const database = {
  prepare: (sql: string) => new Statement(sql),
  batch: (statements: Statement[]) => withClient(async client => {
    await client.query('BEGIN');
    try {
      for (const statement of statements) await statement.execute(client);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  }),
};
