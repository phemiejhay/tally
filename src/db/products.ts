import { db } from "./db";
import { newId } from "../lib/id";
import type { Product } from "../types";

const SHOP_ID = "demo-shop"; // placeholder until we have accounts

export async function addProduct(input: {
  name: string;
  priceKobo: number;
  lowStockAt: number;
}): Promise<void> {
  const product: Product = {
    id: newId(),
    shopId: SHOP_ID,
    updatedAt: Date.now(),
    deletedAt: null,
    ...input,
  };
  await db.products.add(product);
}

// "Soft delete": we mark the record as deleted instead of removing it
export async function deleteProduct(id: string): Promise<void> {
  const now = Date.now();
  await db.products.update(id, { deletedAt: now, updatedAt: now });
}
