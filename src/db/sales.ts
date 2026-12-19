import { db } from "./db";
import { newId } from "../lib/id";
import { SHOP_ID } from "./shop";
import { makeMovement } from "./stock";
import { makeDebtEntry } from "./customers";
import { queueChange } from "../sync/outbox";
import { getSession } from "../auth/session";
import type { Sale, SaleItem } from "../types";

export interface SaleOptions {
  customerId: string | null;
  onCredit: boolean;
}

export async function recordSale(
  lines: SaleItem[],
  options: SaleOptions = { customerId: null, onCredit: false },
): Promise<Sale> {
  if (lines.length === 0) throw new Error("The cart is empty.");
  if (options.onCredit && !options.customerId) {
    throw new Error("Choose a customer to put this on credit.");
  }

  const now = Date.now();
  const saleId = newId();
  const totalKobo = lines.reduce((t, l) => t + l.qty * l.unitPriceKobo, 0);
  const paidKobo = options.onCredit ? 0 : totalKobo;
  const owedKobo = totalKobo - paidKobo;

  const sale: Sale = {
    id: saleId,
    shopId: SHOP_ID,
    updatedAt: now,
    deletedAt: null,
    customerId: options.customerId,
    items: lines,
    totalKobo,
    paidKobo,
    createdAt: now,
    createdBy: getSession()?.user.id ?? "local-user",
  };

  const movements = lines.map((l) =>
    makeMovement(l.productId, -l.qty, "sale", saleId),
  );

  // One transaction: the sale, its stock movements, its debt entry and their outbox
  // notes all save together, or none of them do.
  await db.transaction(
    "rw",
    db.sales,
    db.stockMovements,
    db.debtEntries,
    db.customers,
    db.outbox,
    async () => {
      for (const l of lines) {
        const rows = await db.stockMovements
          .where("productId")
          .equals(l.productId)
          .toArray();
        const inStock = rows.reduce((t, m) => t + m.delta, 0);
        if (inStock < l.qty)
          throw new Error("Not enough stock for one of the items.");
      }

      if (options.customerId) {
        const customer = await db.customers.get(options.customerId);
        if (!customer || customer.deletedAt)
          throw new Error("That customer no longer exists.");
      }

      await db.sales.add(sale);
      await db.stockMovements.bulkAdd(movements);
      await queueChange("sales", [sale.id]);
      await queueChange(
        "stockMovements",
        movements.map((m) => m.id),
      );

      if (owedKobo > 0 && options.customerId) {
        const entry = makeDebtEntry(
          options.customerId,
          owedKobo,
          "sale",
          saleId,
        );
        await db.debtEntries.add(entry);
        await queueChange("debtEntries", [entry.id]);
      }
    },
  );

  return sale;
}
