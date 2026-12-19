import { db } from "./db";
import { newId } from "../lib/id";
import { SHOP_ID } from "./shop";
import { makeMovement } from "./stock";
import { queueChange } from "../sync/outbox";
import type { Product } from "../types";

export async function addProduct(input: {
  name: string;
  priceKobo: number;
  lowStockAt: number;
  startingStock: number;
}): Promise<void> {
  const { startingStock, ...details } = input;

  const product: Product = {
    id: newId(),
    shopId: SHOP_ID,
    updatedAt: Date.now(),
    deletedAt: null,
    ...details,
  };

  await db.transaction(
    "rw",
    db.products,
    db.stockMovements,
    db.outbox,
    async () => {
      await db.products.add(product);
      await queueChange("products", [product.id]);

      if (startingStock > 0) {
        const movement = makeMovement(product.id, startingStock, "restock");
        await db.stockMovements.add(movement);
        await queueChange("stockMovements", [movement.id]);
      }
    },
  );
}

// "Soft delete": we mark the record as deleted instead of removing it
export async function deleteProduct(id: string): Promise<void> {
  const now = Date.now();
  await db.transaction("rw", db.products, db.outbox, async () => {
    await db.products.update(id, { deletedAt: now, updatedAt: now });
    await queueChange("products", [id]);
  });
}
