type Row = Record<string, unknown>;

// What the device calls each table, which table it is in Postgres,
// and how a database row becomes the record shape the app uses.
export const PULL_TABLES: {
  table: string;
  sqlTable: string;
  map: (r: Row) => Record<string, unknown>;
}[] = [
  {
    table: "products",
    sqlTable: "products",
    map: (r) => ({
      id: r.id,
      updatedAt: r.updated_at,
      deletedAt: r.deleted_at,
      name: r.name,
      priceKobo: r.price_kobo,
      lowStockAt: r.low_stock_at,
    }),
  },
  {
    table: "customers",
    sqlTable: "customers",
    map: (r) => ({
      id: r.id,
      updatedAt: r.updated_at,
      deletedAt: r.deleted_at,
      name: r.name,
      phone: r.phone ?? undefined,
    }),
  },
  {
    table: "sales",
    sqlTable: "sales",
    map: (r) => ({
      id: r.id,
      updatedAt: r.updated_at,
      deletedAt: r.deleted_at,
      customerId: r.customer_id,
      items: r.items,
      totalKobo: r.total_kobo,
      paidKobo: r.paid_kobo,
      createdAt: r.created_at,
      createdBy: r.created_by,
    }),
  },
  {
    table: "stockMovements",
    sqlTable: "stock_movements",
    map: (r) => ({
      id: r.id,
      updatedAt: r.updated_at,
      deletedAt: r.deleted_at,
      productId: r.product_id,
      delta: r.delta,
      reason: r.reason,
      saleId: r.sale_id ?? undefined,
      createdAt: r.created_at,
    }),
  },
  {
    table: "debtEntries",
    sqlTable: "debt_entries",
    map: (r) => ({
      id: r.id,
      updatedAt: r.updated_at,
      deletedAt: r.deleted_at,
      customerId: r.customer_id,
      amountKobo: r.amount_kobo,
      reason: r.reason,
      saleId: r.sale_id ?? undefined,
      createdAt: r.created_at,
    }),
  },
];
