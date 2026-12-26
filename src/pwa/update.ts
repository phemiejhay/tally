import { useSyncExternalStore } from "react";

let waiting: ServiceWorker | null = null; // a new version that is downloaded and waiting for a yes
let applying = false; // true once the user has tapped "Update now"
let dismissed = false; // true once the user has tapped "Later"
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useUpdateReady(): boolean {
  return useSyncExternalStore(subscribe, () => waiting !== null);
}

// The user said yes: the waiting version takes over, and the page reloads when it does
export function applyUpdate(): void {
  if (!waiting) return;
  applying = true;
  waiting.postMessage("SKIP_WAITING");
}

// The user said later: stay quiet until the next time the app is opened
export function dismissUpdate(): void {
  dismissed = true;
  waiting = null;
  notify();
}

export function registerServiceWorker(): void {
  // Only in the built app. In `npm run dev` a service worker would cache old code and confuse you.
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (applying) location.reload();
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then((registration) => {
        // A first install has no controller yet. That is not an update, so say nothing.
        const announce = (worker: ServiceWorker | null) => {
          if (worker && navigator.serviceWorker.controller && !dismissed) {
            waiting = worker;
            notify();
          }
        };

        announce(registration.waiting);

        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed") announce(worker);
          });
        });

        // Look for a newer version when the app comes back into view, and every hour
        const check = () => {
          registration.update().catch(() => {}); // fails quietly when offline
        };
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") check();
        });
        setInterval(check, 60 * 60 * 1000);
      })
      .catch((error) =>
        console.warn("The service worker could not start:", error),
      );
  });
}
