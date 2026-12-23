import { env } from 'cloudflare:workers';
import { Client } from 'pg';

async function withClient<T>(run: (client: Client) => Promise<T>) {
  if (!env.TABBY_DATABASE_URL) throw new Error('Missing Tabby database configuration');
  const client = new Client({
    connectionString: env.TABBY_DATABASE_URL,
    connectionTimeoutMillis: 5000,
    statement_timeout: 8000,
  });
  try {
    await client.connect();
    return await run(client);
  } catch (error) {
    const code = error instanceof Error && "code" in error ? String(error.code) : "unknown";
    console.error("Tabby database request failed", code);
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
