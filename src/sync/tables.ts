export const SYNC_TABLES = [
  "products",
  "customers",
  "sales",
  "stockMovements",
  "debtEntries",
] as const;
export type SyncTable = (typeof SYNC_TABLES)[number];

export interface OutboxEntry {
  seq: number; // grows with every change, so order is preserved
  table: SyncTable;
  recordId: string;
}

export interface MetaEntry {
  key: string;
  value: unknown;
}
