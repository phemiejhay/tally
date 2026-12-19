export interface User {
  id: string;
  shopId: string;
  shopName: string;
  name: string;
  email: string;
  role: "owner" | "staff";
}

export interface Session {
  token: string;
  user: User;
}

const KEY = "tally.session";

function read(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null; // corrupted data counts as "not signed in"
  }
}

let current: Session | null = read();
const listeners = new Set<() => void>();

export const getSession = (): Session | null => current;

export function setSession(session: Session | null): void {
  current = session;
  if (session) localStorage.setItem(KEY, JSON.stringify(session));
  else localStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
