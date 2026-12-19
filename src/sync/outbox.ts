import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { SYNC_TABLES, type SyncTable } from "./tables";

// Call this INSIDE the transaction that writes the record, so the data and
// its "needs uploading" note save together or not at all.
export async function queueChange(
  table: SyncTable,
  recordIds: string[],
): Promise<void> {
  if (recordIds.length === 0) return;
  await db.outbox.bulkAdd(recordIds.map((recordId) => ({ table, recordId })));
}

export function usePendingCount(): number | undefined {
  return useLiveQuery(() => db.outbox.count(), []);
}

// Records created before the outbox existed (or before signing in) were never queued.
// Queue them once so they get uploaded too.
export async function ensureInitialQueue(): Promise<void> {
  await db.transaction("rw", db.tables, async () => {
    if (await db.meta.get("initialQueueDone")) return;

    for (const table of SYNC_TABLES) {
      const ids = (await db
        .table(table)
        .toCollection()
        .primaryKeys()) as string[];
      await queueChange(table, ids);
    }
    await db.meta.put({ key: "initialQueueDone", value: true });
  });
}
