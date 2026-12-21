import { useSyncExternalStore } from "react";

export type SyncProblem = "auth" | "network" | "server";

export interface SyncStatus {
  syncing: boolean;
  problem: SyncProblem | null;
  lastSyncedAt: number | null;
  authFailedToken: string | null; // the token the server rejected, so we stop retrying with it
}

let status: SyncStatus = {
  syncing: false,
  problem: null,
  lastSyncedAt: null,
  authFailedToken: null,
};
const listeners = new Set<() => void>();

export const getStatus = (): SyncStatus => status;

export function patchStatus(patch: Partial<SyncStatus>): void {
  status = { ...status, ...patch }; // a new object each time, so React notices the change
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(subscribe, getStatus);
}
