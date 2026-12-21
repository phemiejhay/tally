import { db } from "../db/db";
import { api } from "../auth/api";
import { SHOP_ID } from "../db/shop";
import { shouldApply } from "./merge";
import type { SyncTable } from "./tables";

interface Change {
  table: SyncTable;
  record: { id: string; updatedAt: number } & Record<string, unknown>;
}

interface PullResponse {
  changes: Change[];
  cursor: number;
  more: boolean;
}

const MUTABLE: SyncTable[] = ["products", "customers"];

export async function pullChanges(): Promise<number> {
  let applied = 0;

  for (;;) {
    const saved = await db.meta.get("pullCursor");
    const since = typeof saved?.value === "number" ? saved.value : 0;

    const response = await api<PullResponse>(
      `/sync/pull?since=${since}&limit=300`,
    );

    await db.transaction(
      "rw",
      [
        db.products,
        db.customers,
        db.sales,
        db.stockMovements,
        db.debtEntries,
        db.meta,
      ],
      async () => {
        for (const { table, record } of response.changes) {
          const local = await db.table(table).get(record.id);

          if (shouldApply(MUTABLE.includes(table), local, record)) {
            // Written straight to the tables. We deliberately do NOT queue these in the outbox,
            // or the change would be sent back to the server, and on to every other device, forever.
            await db.table(table).put({ ...record, shopId: SHOP_ID });
            applied++;
          }
        }

        // The cursor moves in the SAME transaction as the data. If the app is closed
        // halfway, either both saved or neither did, so no change can be skipped.
        await db.meta.put({ key: "pullCursor", value: response.cursor });
      },
    );

    if (!response.more) break;
  }

  return applied;
}
