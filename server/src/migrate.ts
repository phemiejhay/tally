import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { pool } from "./db.js";

const dir = join(process.cwd(), "migrations");

async function run() {
  await pool.query(
    "create table if not exists _migrations (name text primary key, applied_at bigint not null)",
  );
  const applied = new Set(
    (await pool.query("select name from _migrations")).rows.map(
      (r) => r.name as string,
    ),
  );
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();

  for (const file of files) {
    if (applied.has(file)) continue;

    const sql = await readFile(join(dir, file), "utf8");
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query(sql);
      await client.query(
        "insert into _migrations (name, applied_at) values ($1, $2)",
        [file, Date.now()],
      );
      await client.query("commit");
      console.log(`Applied ${file}`);
    } catch (err) {
      await client.query("rollback");
      throw err;
    } finally {
      client.release();
    }
  }
  console.log("Database is up to date.");
}

run()
  .then(() => pool.end())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
