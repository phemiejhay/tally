import { db } from "./db";
import { newId } from "../lib/id";
import { SHOP_ID } from "./shop";
import { queueChange } from "../sync/outbox";
import type { Customer, DebtEntry } from "../types";

export function makeDebtEntry(
  customerId: string,
  amountKobo: number,
  reason: DebtEntry["reason"],
  saleId?: string,
): DebtEntry {
  const now = Date.now();
  return {
    id: newId(),
    shopId: SHOP_ID,
    updatedAt: now,
    deletedAt: null,
    customerId,
    amountKobo,
    reason,
    saleId,
    createdAt: now,
  };
}

// Debt is never stored. It is the sum of every entry for that customer.
export function sumDebtByCustomer(entries: DebtEntry[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const e of entries) {
    totals.set(e.customerId, (totals.get(e.customerId) ?? 0) + e.amountKobo);
  }
  return totals;
}

export async function addCustomer(input: {
  name: string;
  phone?: string;
}): Promise<void> {
  const customer: Customer = {
    id: newId(),
    shopId: SHOP_ID,
    updatedAt: Date.now(),
    deletedAt: null,
    name: input.name,
    phone: input.phone || undefined,
  };

  await db.transaction("rw", db.customers, db.outbox, async () => {
    await db.customers.add(customer);
    await queueChange("customers", [customer.id]);
  });
}

export async function recordPayment(
  customerId: string,
  amountKobo: number,
): Promise<void> {
  if (!Number.isInteger(amountKobo) || amountKobo <= 0) {
    throw new Error("Enter an amount above zero.");
  }

  await db.transaction("rw", db.debtEntries, db.outbox, async () => {
    const rows = await db.debtEntries
      .where("customerId")
      .equals(customerId)
      .toArray();
    const owed = rows.reduce((t, e) => t + e.amountKobo, 0);
    if (amountKobo > owed)
      throw new Error("That is more than the customer owes.");

    // A payment is a NEGATIVE entry
    const entry = makeDebtEntry(customerId, -amountKobo, "payment");
    await db.debtEntries.add(entry);
    await queueChange("debtEntries", [entry.id]);
  });
}
