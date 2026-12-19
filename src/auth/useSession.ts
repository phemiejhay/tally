import { useSyncExternalStore } from "react";
import { getSession, subscribe } from "./session";

// React's built-in hook for plugging in a store that lives outside React
export function useSession() {
  return useSyncExternalStore(subscribe, getSession);
}
