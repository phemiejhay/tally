import { db } from "./db";
import { newId } from "../lib/id";
import { SHOP_ID } from "./shop";
import { makeMovement } from "./stock";
import type { Sale, SaleItem } from "../types";

export async function recordSale(lines: SaleItem[]): Promise<Sale> {
  if (lines.length === 0) throw new Error("The cart is empty.");

  const now = Date.now();
  const saleId = newId();
  const totalKobo = lines.reduce((t, l) => t + l.qty * l.unitPriceKobo, 0);

  const sale: Sale = {
    id: saleId,
    shopId: SHOP_ID,
    updatedAt: now,
    deletedAt: null,
    customerId: null,
    items: lines,
    totalKobo,
    paidKobo: totalKobo, // credit sales come in Phase 4
    createdAt: now,
    createdBy: "local-user", // placeholder until we have accounts
  };

  const movements = lines.map((l) =>
    makeMovement(l.productId, -l.qty, "sale", saleId),
  );

  // One transaction: everything below succeeds together or not at all
  await db.transaction("rw", db.sales, db.stockMovements, async () => {
    for (const l of lines) {
      const rows = await db.stockMovements
        .where("productId")
        .equals(l.productId)
        .toArray();
      const inStock = rows.reduce((t, m) => t + m.delta, 0);
      if (inStock < l.qty)
        throw new Error("Not enough stock for one of the items.");
    }

    await db.sales.add(sale);

    await db.stockMovements.bulkAdd(movements);
  });

  return sale;
}
