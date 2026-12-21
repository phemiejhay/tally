import { useEffect } from "react";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { useSession } from "../auth/useSession";
import { getSession } from "../auth/session";
import { usePendingCount } from "./outbox";
import { getStatus } from "./status";
import { syncNow } from "./engine";

const CHECK_EVERY = 30_000; // ms
const AFTER_CHANGE = 1_500; // ms of quiet before uploading a change

// Don't retry automatically with a token the server has already rejected
function canAutoSync(): boolean {
  const session = getSession();
  return !!session && session.token !== getStatus().authFailedToken;
}

export function useAutoSync(): void {
  const online = useOnlineStatus();
  const token = useSession()?.token;
  const pending = usePendingCount() ?? 0;

  // Soon after something changes on this device
  useEffect(() => {
    if (!online || pending === 0) return;
    const timer = setTimeout(() => {
      if (canAutoSync()) void syncNow();
    }, AFTER_CHANGE);
    return () => clearTimeout(timer);
  }, [online, pending, token]);

  // When the app opens or the connection returns, when the tab comes back into view,
  // and on a regular check, which is how changes from other devices arrive
  useEffect(() => {
    if (!online || !token) return;

    const run = () => {
      if (document.visibilityState === "visible" && canAutoSync())
        void syncNow();
    };

    run();
    const timer = setInterval(run, CHECK_EVERY);
    document.addEventListener("visibilitychange", run);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", run);
    };
  }, [online, token]);
}
