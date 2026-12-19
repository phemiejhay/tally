import { db } from "./db";

// Empties every table on this device
export async function clearLocalData(): Promise<void> {
  await db.transaction("rw", db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()));
  });
}
