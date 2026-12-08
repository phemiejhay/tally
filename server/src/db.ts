import pg from "pg";
import { env } from "./env.js";

// Postgres sends bigint (type 20) as text. Our money and timestamps fit safely in a JS number.
pg.types.setTypeParser(20, (value) => Number(value));

export const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  max: 5,
  connectionTimeoutMillis: 15000, // allows for Neon waking up from idle
});

// Runs several queries as one all-or-nothing unit, like the Dexie transactions in the app
export async function withTransaction<T>(
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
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
