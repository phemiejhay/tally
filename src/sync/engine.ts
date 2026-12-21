import { ApiError } from "../auth/api";
import { getSession } from "../auth/session";
import { pushChanges } from "./push";
import { pullChanges } from "./pull";
import { patchStatus } from "./status";

let running: Promise<void> | null = null;

// Only one sync at a time. Calling this while one is running just waits for it.
export function syncNow(): Promise<void> {
  if (!running) {
    running = doSync().finally(() => {
      running = null;
    });
  }
  return running;
}

async function doSync(): Promise<void> {
  const session = getSession();
  if (!session) return;

  patchStatus({ syncing: true });
  try {
    await pushChanges(); // always send first, so our own changes are on the server before we read
    await pullChanges();
    patchStatus({
      syncing: false,
      problem: null,
      authFailedToken: null,
      lastSyncedAt: Date.now(),
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      patchStatus({
        syncing: false,
        problem: "auth",
        authFailedToken: session.token,
      });
    } else if (err instanceof ApiError && err.status === 0) {
      patchStatus({ syncing: false, problem: "network" });
    } else {
      patchStatus({ syncing: false, problem: "server" });
    }
  }
}
