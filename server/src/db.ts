import pg from "pg";
import { env } from "./env.js";

// Postgres sends bigint (type 20) as text. Our money and timestamps fit safely in a JS number.
pg.types.setTypeParser(20, (value) => Number(value));

export const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  max: 5,
  connectionTimeoutMillis: 15000, // allows for Neon waking up from idle
});

async function run<T>(
  begin: string,
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query(begin);
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}

// Several queries as one all-or-nothing unit
export function withTransaction<T>(
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  return run("begin", fn);
}

// Read-only, and every query inside sees the same frozen picture of the database
export function withReadSnapshot<T>(
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  return run("begin isolation level repeatable read read only", fn);
}
