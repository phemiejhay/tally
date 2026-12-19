import { useEffect, useState } from "react";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { ensureInitialQueue, usePendingCount } from "../sync/outbox";
import { pushChanges } from "../sync/push";
import { ApiError } from "../auth/api";

export function SyncBadge() {
  const online = useOnlineStatus();
  const pending = usePendingCount() ?? 0;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Queue any records that existed before the outbox did
  useEffect(() => {
    void ensureInitialQueue();
  }, []);

  async function syncNow() {
    if (busy || !online) return;
    setBusy(true);
    setError("");
    try {
      await pushChanges();
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "Sign in again to sync"
          : "Sync failed. Tap to retry",
      );
    } finally {
      setBusy(false);
    }
  }

  let label: string;
  if (!online) label = `Offline · ${pending} waiting`;
  else if (busy) label = "Syncing…";
  else if (error) label = error;
  else if (pending > 0) label = `${pending} waiting · tap to upload`;
  else label = "Nothing waiting";

  return (
    <button
      type="button"
      className={"sync" + (!online || error ? " off" : "")}
      onClick={syncNow}
      disabled={busy}
    >
      <i />
      <span aria-live="polite">{label}</span>
    </button>
  );
}
