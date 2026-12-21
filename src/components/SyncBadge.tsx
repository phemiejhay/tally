import { useEffect } from "react";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { ensureInitialQueue, usePendingCount } from "../sync/outbox";
import { syncNow } from "../sync/engine";
import { useSyncStatus } from "../sync/status";
import { logout } from "../auth/auth";

export function SyncBadge() {
  const online = useOnlineStatus();
  const pending = usePendingCount() ?? 0;
  const status = useSyncStatus();

  useEffect(() => {
    void ensureInitialQueue();
  }, []);

  let label: string;
  let warn = false;

  if (!online) {
    label = `Offline · ${pending} waiting`;
    warn = true;
  } else if (status.syncing) {
    label = "Syncing…";
  } else if (status.problem === "auth") {
    label = "Sign in again to sync";
    warn = true;
  } else if (status.problem) {
    label = `Can’t sync · ${pending} waiting`;
    warn = true;
  } else if (pending > 0) {
    label = `${pending} waiting`;
  } else {
    label = "Synced";
  }

  function handleClick() {
    if (status.problem === "auth") {
      const ok = window.confirm(
        "Your sign-in has expired. Log out and sign in again to keep syncing? Your data stays on this device.",
      );
      if (ok) logout();
      return;
    }
    if (online && !status.syncing) void syncNow();
  }

  const title = status.lastSyncedAt
    ? `Last synced at ${new Date(status.lastSyncedAt).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" })}`
    : "Not synced yet";

  return (
    <button
      type="button"
      className={"sync" + (warn ? " off" : "")}
      onClick={handleClick}
      title={title}
    >
      <i />
      <span aria-live="polite">{label}</span>
    </button>
  );
}
