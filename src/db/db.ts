import Dexie, { type EntityTable } from "dexie";
import type {
  Customer,
  DebtEntry,
  Product,
  Sale,
  StockMovement,
} from "../types";

export const db = new Dexie("tally") as Dexie & {
  products: EntityTable<Product, "id">;
  stockMovements: EntityTable<StockMovement, "id">;
  sales: EntityTable<Sale, "id">;
  customers: EntityTable<Customer, "id">;
  debtEntries: EntityTable<DebtEntry, "id">;
};

db.version(1).stores({
  products: "id, shopId, name, updatedAt",
});

db.version(2).stores({
  products: "id, shopId, name, updatedAt",
  stockMovements: "id, productId, saleId, createdAt",
  sales: "id, createdAt",
});

db.version(3).stores({
  products: "id, shopId, name, updatedAt",
  stockMovements: "id, productId, saleId, createdAt",
  sales: "id, createdAt",
  customers: "id, shopId, name, updatedAt",
  debtEntries: "id, customerId, saleId, createdAt",
});
