import { useSyncExternalStore } from "react";

// Not in TypeScript's built-in types yet, so we describe the parts we use
interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let saved: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// The browser fires this once, early. We keep the event and show our own Install button later.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  saved = event as InstallEvent;
  notify();
});

window.addEventListener("appinstalled", () => {
  saved = null;
  notify();
});

export function useCanInstall(): boolean {
  return useSyncExternalStore(subscribe, () => saved !== null);
}

export async function promptInstall(): Promise<void> {
  if (!saved) return;
  const event = saved;
  saved = null; // the browser allows each event to be used only once
  notify();
  await event.prompt();
  await event.userChoice;
}
