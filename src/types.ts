export type Role = "owner" | "staff";

// Fields every record shares
interface BaseRecord {
  id: string; // UUID, created on the device so offline records already have an identity
  shopId: string;
  updatedAt: number; // milliseconds since 1970
  deletedAt?: number | null;
}

export interface Product extends BaseRecord {
  name: string;
  priceKobo: number; // money is ALWAYS whole kobo, never decimals
  lowStockAt: number;
}

export interface Customer extends BaseRecord {
  name: string;
  phone?: string;
}

export interface SaleItem {
  productId: string;
  qty: number;
  unitPriceKobo: number;
}

export interface Sale extends BaseRecord {
  customerId: string | null;
  items: SaleItem[];
  totalKobo: number;
  paidKobo: number; // totalKobo minus paidKobo is what goes on the customer's debt
  createdAt: number;
  createdBy: string;
}

// Stock is never stored as a number. It is the SUM of these entries.
export interface StockMovement extends BaseRecord {
  productId: string;
  delta: number; // +10 restock, -2 sale, -1 adjustment
  reason: "sale" | "restock" | "adjustment";
  saleId?: string;
  createdAt: number;
}

// A customer's debt is the SUM of these entries.
export interface DebtEntry extends BaseRecord {
  customerId: string;
  amountKobo: number; // positive = they owe more, negative = they paid
  reason: "sale" | "payment" | "adjustment";
  saleId?: string;
  createdAt: number;
}
