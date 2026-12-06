import { db } from "./db";
import { newId } from "../lib/id";
import { SHOP_ID } from "./shop";
import type { StockMovement } from "../types";

export function makeMovement(
  productId: string,
  delta: number,
  reason: StockMovement["reason"],
  saleId?: string,
): StockMovement {
  const now = Date.now();
  return {
    id: newId(),
    shopId: SHOP_ID,
    updatedAt: now,
    deletedAt: null,
    productId,
    delta,
    reason,
    saleId,
    createdAt: now,
  };
}

// Stock is never stored. It is the sum of every movement for that product.
export function sumByProduct(movements: StockMovement[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const m of movements) {
    totals.set(m.productId, (totals.get(m.productId) ?? 0) + m.delta);
  }
  return totals;
}

export async function addStock(productId: string, qty: number): Promise<void> {
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new Error("Enter a whole number above zero.");
  }
  await db.stockMovements.add(makeMovement(productId, qty, "restock"));
}
