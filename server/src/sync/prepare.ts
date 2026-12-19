export const SYNC_TABLES = [
  "products",
  "customers",
  "sales",
  "stockMovements",
  "debtEntries",
] as const;
export type SyncTable = (typeof SYNC_TABLES)[number];

export interface Caller {
  userId: string;
  shopId: string;
  role: "owner" | "staff";
}

export type Prepared =
  | { ok: true; sql: string; values: unknown[] }
  | { ok: false; error: string };

type Rec = Record<string, unknown>;
type Fields = { error: string } | { values: unknown[] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_MONEY = 1_000_000_000_000; // 10 billion naira, in kobo
const MAX_QTY = 1_000_000;
const DAY = 24 * 60 * 60 * 1000;

const isRec = (v: unknown): v is Rec =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isUuid = (v: unknown): v is string =>
  typeof v === "string" && UUID.test(v);
const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
const isText = (v: unknown, max: number): v is string =>
  typeof v === "string" && v.trim().length > 0 && v.length <= max;
const isTime = (v: unknown, now: number): v is number => isInt(v, 1, now + DAY);
const isOneOf = <T extends string>(v: unknown, options: readonly T[]): v is T =>
  typeof v === "string" && (options as readonly string[]).includes(v);

// ---------- Per-table checks: each returns the column values in order, or an error ----------

function productFields(r: Rec): Fields {
  const { name, priceKobo, lowStockAt } = r;
  if (!isText(name, 120))
    return { error: "Product name is missing or too long." };
  if (!isInt(priceKobo, 0, MAX_MONEY))
    return { error: "Product price is not valid." };
  if (!isInt(lowStockAt, 0, MAX_QTY))
    return { error: "Low-stock level is not valid." };
  return { values: [name.trim(), priceKobo, lowStockAt] };
}

function customerFields(r: Rec): Fields {
  const { name, phone } = r;
  if (!isText(name, 120))
    return { error: "Customer name is missing or too long." };

  let cleanPhone: string | null = null;
  if (phone != null) {
    if (!isText(phone, 40)) return { error: "Phone number is not valid." };
    cleanPhone = phone.trim();
  }
  return { values: [name.trim(), cleanPhone] };
}

function saleFields(r: Rec, now: number, caller: Caller): Fields {
  const { customerId, items, totalKobo, paidKobo, createdAt } = r;

  let customer: string | null = null;
  if (customerId != null) {
    if (!isUuid(customerId)) return { error: "Sale customer is not valid." };
    customer = customerId;
  }

  if (!Array.isArray(items) || items.length === 0 || items.length > 200) {
    return { error: "A sale needs between 1 and 200 items." };
  }

  const cleanItems: {
    productId: string;
    qty: number;
    unitPriceKobo: number;
  }[] = [];
  let sum = 0;
  for (const item of items) {
    if (!isRec(item)) return { error: "A sale item is not valid." };
    const { productId, qty, unitPriceKobo } = item;
    if (
      !isUuid(productId) ||
      !isInt(qty, 1, MAX_QTY) ||
      !isInt(unitPriceKobo, 0, MAX_MONEY)
    ) {
      return { error: "A sale item is not valid." };
    }
    cleanItems.push({ productId, qty, unitPriceKobo });
    sum += qty * unitPriceKobo;
  }

  if (!isInt(totalKobo, 0, MAX_MONEY) || totalKobo !== sum) {
    return { error: "The sale total does not match its items." };
  }
  if (!isInt(paidKobo, 0, totalKobo))
    return { error: "The amount paid is not valid." };
  if (paidKobo < totalKobo && customer === null) {
    return { error: "A sale that is not fully paid needs a customer." };
  }
  if (!isTime(createdAt, now)) return { error: "The sale time is not valid." };

  // created_by always comes from the token, never from the device
  return {
    values: [
      customer,
      JSON.stringify(cleanItems),
      totalKobo,
      paidKobo,
      createdAt,
      caller.userId,
    ],
  };
}

function movementFields(r: Rec, now: number, caller: Caller): Fields {
  const { productId, delta, reason, saleId, createdAt } = r;
  if (!isUuid(productId))
    return { error: "Stock movement product is not valid." };
  if (!isInt(delta, -MAX_QTY, MAX_QTY) || delta === 0)
    return { error: "Stock change is not valid." };
  if (!isOneOf(reason, ["sale", "restock", "adjustment"] as const))
    return { error: "Stock reason is not valid." };
  if (reason === "sale" && delta > 0)
    return { error: "A sale cannot add stock." };
  if (reason === "restock" && delta < 0)
    return { error: "A restock cannot remove stock." };
  if (caller.role === "staff" && reason !== "sale") {
    return { error: "Only the owner can restock or adjust stock." };
  }

  let sale: string | null = null;
  if (saleId != null) {
    if (!isUuid(saleId)) return { error: "Sale reference is not valid." };
    sale = saleId;
  }
  if (!isTime(createdAt, now))
    return { error: "The movement time is not valid." };

  return { values: [productId, delta, reason, sale, createdAt] };
}

function debtFields(r: Rec, now: number, caller: Caller): Fields {
  const { customerId, amountKobo, reason, saleId, createdAt } = r;
  if (!isUuid(customerId)) return { error: "Debt customer is not valid." };
  if (!isInt(amountKobo, -MAX_MONEY, MAX_MONEY) || amountKobo === 0)
    return { error: "Debt amount is not valid." };
  if (!isOneOf(reason, ["sale", "payment", "adjustment"] as const))
    return { error: "Debt reason is not valid." };
  if (reason === "sale" && amountKobo < 0)
    return { error: "A credit sale cannot reduce debt." };
  if (reason === "payment" && amountKobo > 0)
    return { error: "A payment cannot increase debt." };
  if (caller.role === "staff" && reason === "adjustment") {
    return { error: "Only the owner can adjust debts." };
  }

  let sale: string | null = null;
  if (saleId != null) {
    if (!isUuid(saleId)) return { error: "Sale reference is not valid." };
    sale = saleId;
  }
  if (!isTime(createdAt, now)) return { error: "The entry time is not valid." };

  return { values: [customerId, amountKobo, reason, sale, createdAt] };
}

// ---------- How each table is stored ----------

interface Def {
  sqlTable: string;
  mutable: boolean; // true: last edit wins. false: append-only ledger.
  columns: string[]; // data columns, in the same order as the values above
}

const DEFS: Record<SyncTable, Def> = {
  products: {
    sqlTable: "products",
    mutable: true,
    columns: ["name", "price_kobo", "low_stock_at"],
  },
  customers: {
    sqlTable: "customers",
    mutable: true,
    columns: ["name", "phone"],
  },
  sales: {
    sqlTable: "sales",
    mutable: false,
    columns: [
      "customer_id",
      "items",
      "total_kobo",
      "paid_kobo",
      "created_at",
      "created_by",
    ],
  },
  stockMovements: {
    sqlTable: "stock_movements",
    mutable: false,
    columns: ["product_id", "delta", "reason", "sale_id", "created_at"],
  },
  debtEntries: {
    sqlTable: "debt_entries",
    mutable: false,
    columns: ["customer_id", "amount_kobo", "reason", "sale_id", "created_at"],
  },
};

const builders: Record<
  SyncTable,
  (r: Rec, now: number, caller: Caller) => Fields
> = {
  products: (r) => productFields(r),
  customers: (r) => customerFields(r),
  sales: saleFields,
  stockMovements: movementFields,
  debtEntries: debtFields,
};

const fail = (error: string): Prepared => ({ ok: false, error });

export function prepareChange(
  table: unknown,
  record: unknown,
  caller: Caller,
  now: number = Date.now(),
): Prepared {
  if (!isOneOf(table, SYNC_TABLES)) return fail("Unknown table.");
  if (!isRec(record)) return fail("The record is missing.");

  const { id, updatedAt, deletedAt } = record;
  if (!isUuid(id)) return fail("The record id is not valid.");
  if (!isTime(updatedAt, now))
    return fail("The record time is not valid. Is the device clock correct?");
  if (deletedAt != null && !isTime(deletedAt, now))
    return fail("The deleted time is not valid.");

  if (caller.role === "staff") {
    if (table === "products")
      return fail("Only the owner can change products.");
    if (deletedAt != null) return fail("Only the owner can delete records.");
  }

  const fields = builders[table](record, now, caller);
  if ("error" in fields) return fail(fields.error);

  const def = DEFS[table];
  const insertOnly = !def.mutable || caller.role === "staff"; // staff may add customers but never edit them

  const columns = ["id", "shop_id", ...def.columns, "updated_at", "deleted_at"];
  // shop_id is always the caller's shop from the token. Whatever shopId the device sent is ignored.
  const values = [
    id,
    caller.shopId,
    ...fields.values,
    updatedAt,
    deletedAt ?? null,
  ];
  const placeholders = columns.map((c, i) =>
    c === "items" ? `$${i + 1}::jsonb` : `$${i + 1}`,
  );

  // Table and column names come from the constants above. Only VALUES come from the device,
  // and those are always passed as parameters, never glued into the SQL text.
  let sql =
    `insert into ${def.sqlTable} (${columns.join(", ")}) ` +
    `values (${placeholders.join(", ")}) on conflict (id) `;

  if (insertOnly) {
    sql += "do nothing";
  } else {
    const sets = [...def.columns, "updated_at", "deleted_at"].map(
      (c) => `${c} = excluded.${c}`,
    );
    sets.push("server_seq = nextval('change_seq')");
    sql +=
      `do update set ${sets.join(", ")} ` +
      `where ${def.sqlTable}.shop_id = excluded.shop_id and excluded.updated_at > ${def.sqlTable}.updated_at`;
  }

  return { ok: true, sql, values };
}
