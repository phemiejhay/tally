import { api } from "./api";
import { setSession, type Session } from "./session";
import { clearLocalData } from "../db/maintenance";

const LAST_SHOP_KEY = "tally.lastShopId";

async function startSession(result: Session): Promise<void> {
  const lastShop = localStorage.getItem(LAST_SHOP_KEY);

  // A different shop is signing in on this device: don't mix the two shops' data
  if (lastShop && lastShop !== result.user.shopId) {
    const ok = window.confirm(
      "This device still holds data from a different shop. Continue and remove it from this device?",
    );
    if (!ok)
      throw new Error(
        "Cancelled. The other shop’s data is still on this device.",
      );
    await clearLocalData();
  }

  localStorage.setItem(LAST_SHOP_KEY, result.user.shopId);
  setSession(result);
}

export async function login(email: string, password: string): Promise<void> {
  const result = await api<Session>("/auth/login", {
    method: "POST",
    auth: false,
    body: { email: email.trim(), password },
  });
  await startSession(result);
}

export async function register(input: {
  shopName: string;
  name: string;
  email: string;
  password: string;
}): Promise<void> {
  const result = await api<Session>("/auth/register", {
    method: "POST",
    auth: false,
    body: {
      shopName: input.shopName.trim(),
      name: input.name.trim(),
      email: input.email.trim(),
      password: input.password,
    },
  });
  await startSession(result);
}

// Logging out hides the app but keeps this shop's data on the device
export function logout(): void {
  setSession(null);
}
