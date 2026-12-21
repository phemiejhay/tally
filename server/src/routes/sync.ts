import type { FastifyPluginAsync } from "fastify";
import { withReadSnapshot, withTransaction } from "../db.js";
import { authenticate } from "../auth/guards.js";
import { prepareChange } from "../sync/prepare.js";
import { takePage, type SeqRow } from "../sync/page.js";
import { PULL_TABLES } from "../sync/pull.js";

interface Change {
  table: unknown;
  record: unknown;
}

const idOf = (record: unknown): unknown =>
  typeof record === "object" && record !== null
    ? (record as { id?: unknown }).id
    : undefined;

export const syncRoutes: FastifyPluginAsync = async (app) => {
  // ---------- Device sends its changes ----------
  app.post<{ Body: { changes: Change[] } }>(
    "/sync/push",
    {
      preHandler: authenticate,
      bodyLimit: 2 * 1024 * 1024,
      schema: {
        body: {
          type: "object",
          required: ["changes"],
          additionalProperties: false,
          properties: {
            changes: {
              type: "array",
              maxItems: 500,
              items: { type: "object" },
            },
          },
        },
      },
    },
    async (request) => {
      const caller = {
        userId: request.user.sub,
        shopId: request.user.shopId,
        role: request.user.role,
      };

      let accepted = 0;
      const rejected: { table: unknown; id: unknown; error: string }[] = [];

      await withTransaction(async (client) => {
        // One push per shop at a time, so server numbers appear in commit order
        // (otherwise a pull could skip a number that commits late).
        await client.query("select pg_advisory_xact_lock(hashtext($1))", [
          caller.shopId,
        ]);

        for (const change of request.body.changes) {
          const prepared = prepareChange(change.table, change.record, caller);

          if (!prepared.ok) {
            rejected.push({
              table: change.table,
              id: idOf(change.record),
              error: prepared.error,
            });
            continue;
          }

          // A savepoint lets one failing record roll back alone, without losing the whole batch
          await client.query("savepoint change");
          try {
            await client.query(prepared.sql, prepared.values);
            await client.query("release savepoint change");
            accepted++;
          } catch {
            await client.query("rollback to savepoint change");
            rejected.push({
              table: change.table,
              id: idOf(change.record),
              error: "The database refused this record.",
            });
          }
        }
      });

      if (rejected.length > 0) {
        request.log.warn(
          { count: rejected.length },
          "some pushed changes were rejected",
        );
      }
      return { accepted, rejected };
    },
  );

  // ---------- Device asks "what changed after number N?" ----------
  app.get<{ Querystring: { since: number; limit: number } }>(
    "/sync/pull",
    {
      preHandler: authenticate,
      schema: {
        querystring: {
          type: "object",
          properties: {
            since: { type: "integer", minimum: 0, default: 0 },
            limit: { type: "integer", minimum: 1, maximum: 500, default: 300 },
          },
        },
      },
    },
    async (request) => {
      const { since, limit } = request.query;
      const shopId = request.user.shopId; // from the token, never from the request
      const rows: SeqRow<{ table: string; record: unknown }>[] = [];

      await withReadSnapshot(async (client) => {
        for (const def of PULL_TABLES) {
          // Table names come from the constants above. Values are parameters.
          const result = await client.query(
            `select * from ${def.sqlTable}
             where shop_id = $1 and server_seq > $2
             order by server_seq
             limit $3`,
            [shopId, since, limit + 1],
          );
          for (const row of result.rows) {
            rows.push({
              seq: row.server_seq,
              item: { table: def.table, record: def.map(row) },
            });
          }
        }
      });

      const { page, cursor, more } = takePage(rows, limit, since);
      return { changes: page, cursor, more };
    },
  );
};
