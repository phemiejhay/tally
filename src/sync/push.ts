import { db } from "../db/db";
import { api } from "../auth/api";
import { getSession } from "../auth/session";
import { ensureInitialQueue } from "./outbox";
import type { OutboxEntry } from "./tables";

interface PushResponse {
  accepted: number;
  rejected: { table: string; id: string; error: string }[];
}

export interface PushResult {
  accepted: number;
  rejected: number;
}

const BATCH = 200;
let running: Promise<PushResult> | null = null;

// Only one push at a time. A second call just waits for the first.
export function pushChanges(): Promise<PushResult> {
  if (!running) {
    running = doPush().finally(() => {
      running = null;
    });
  }
  return running;
}

async function doPush(): Promise<PushResult> {
  const result: PushResult = { accepted: 0, rejected: 0 };
  if (!getSession()) return result;

  await ensureInitialQueue();

  for (;;) {
    const entries: OutboxEntry[] = await db.outbox
      .orderBy("seq")
      .limit(BATCH)
      .toArray();
    if (entries.length === 0) break;

    // Many edits of one record become one change, using the record as it is NOW
    const seen = new Set<string>();
    const changes: { table: string; record: unknown }[] = [];
    for (const entry of entries) {
      const key = `${entry.table}:${entry.recordId}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const record = await db.table(entry.table).get(entry.recordId);
      if (record) changes.push({ table: entry.table, record });
    }

    if (changes.length > 0) {
      const response = await api<PushResponse>("/sync/push", {
        method: "POST",
        body: { changes },
      });
      result.accepted += response.accepted;
      result.rejected += response.rejected.length;
      if (response.rejected.length > 0) {
        console.warn("The server rejected some changes:", response.rejected);
      }
    }

    // Reached only if the request succeeded. A network error above skips this line,
    // so nothing is lost and the next push retries the same entries.
    await db.outbox.bulkDelete(entries.map((e) => e.seq));
  }

  return result;
}
