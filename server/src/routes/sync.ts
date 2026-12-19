import type { FastifyPluginAsync } from "fastify";
import { withTransaction } from "../db.js";
import { authenticate } from "../auth/guards.js";
import { prepareChange } from "../sync/prepare.js";

interface Change {
  table: unknown;
  record: unknown;
}

const idOf = (record: unknown): unknown =>
  typeof record === "object" && record !== null
    ? (record as { id?: unknown }).id
    : undefined;

export const syncRoutes: FastifyPluginAsync = async (app) => {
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
};
