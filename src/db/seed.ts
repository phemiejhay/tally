import { db } from "./db";
import { newId } from "../lib/id";
import { SHOP_ID } from "./shop";
import { makeMovement } from "./stock";
import { makeDebtEntry } from "./customers";
import { startOfDay } from "../lib/dates";
import { queueChange } from "../sync/outbox";
import type {
  Customer,
  DebtEntry,
  Product,
  Sale,
  SaleItem,
  StockMovement,
} from "../types";

const DAY = 24 * 60 * 60 * 1000;
const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
const between = (min: number, max: number) =>
  min + Math.floor(Math.random() * (max - min + 1));

export async function seedDemoData(): Promise<void> {
  const now = Date.now();
  const base = { shopId: SHOP_ID, updatedAt: now, deletedAt: null };

  const catalog: [string, number][] = [
    ["Rice, 5 kg", 950000],
    ["Beans, 1 kg", 220000],
    ["Garri, 2 kg", 180000],
    ["Bottled water, pack", 240000],
    ["Indomie, carton", 680000],
    ["Sugar, 1 kg", 210000],
  ];

  const products: Product[] = catalog.map(([name, priceKobo]) => ({
    ...base,
    id: newId(),
    name,
    priceKobo,
    lowStockAt: 10,
  }));
  const customers: Customer[] = ["Ada Okafor", "Bayo Stores", "Mrs Eze"].map(
    (name) => ({
      ...base,
      id: newId(),
      name,
    }),
  );

  // Everyone starts with 200 units, 15 days ago
  const movements: StockMovement[] = products.map((p) => ({
    ...makeMovement(p.id, 200, "restock"),
    createdAt: now - 15 * DAY,
  }));
  const debts: DebtEntry[] = [];
  const sales: Sale[] = [];

  // 14 days of sales, 2 to 5 per day, about a quarter on credit
  for (let ago = 13; ago >= 0; ago--) {
    const dayStart = startOfDay(now - ago * DAY);

    for (let n = between(2, 5); n > 0; n--) {
      const createdAt = Math.min(
        dayStart + between(8, 19) * 3600000 + between(0, 59) * 60000,
        now - 60000, // never in the future
      );

      const lines: SaleItem[] = [];
      for (let k = between(1, 3); k > 0; k--) {
        const p = pick(products);
        if (!lines.some((l) => l.productId === p.id)) {
          lines.push({
            productId: p.id,
            qty: between(1, 4),
            unitPriceKobo: p.priceKobo,
          });
        }
      }

      const totalKobo = lines.reduce((t, l) => t + l.qty * l.unitPriceKobo, 0);
      const customer = Math.random() < 0.25 ? pick(customers) : null;
      const id = newId();

      sales.push({
        ...base,
        id,
        customerId: customer?.id ?? null,
        items: lines,
        totalKobo,
        paidKobo: customer ? 0 : totalKobo,
        createdAt,
        createdBy: "demo",
      });
      lines.forEach((l) =>
        movements.push({
          ...makeMovement(l.productId, -l.qty, "sale", id),
          createdAt,
        }),
      );
      if (customer)
        debts.push({
          ...makeDebtEntry(customer.id, totalKobo, "sale", id),
          createdAt,
        });
    }
  }

  // Each customer pays back about half of what they owe
  for (const c of customers) {
    const owed = debts
      .filter((d) => d.customerId === c.id)
      .reduce((t, d) => t + d.amountKobo, 0);
    const half = Math.floor(owed / 2);
    if (half > 0) {
      debts.push({
        ...makeDebtEntry(c.id, -half, "payment"),
        createdAt: now - DAY / 2,
      });
    }
  }

  await db.transaction(
    "rw",
    [
      db.products,
      db.customers,
      db.sales,
      db.stockMovements,
      db.debtEntries,
      db.outbox,
    ],
    async () => {
      await db.products.bulkAdd(products);
      await db.customers.bulkAdd(customers);
      await db.sales.bulkAdd(sales);
      await db.stockMovements.bulkAdd(movements);
      await db.debtEntries.bulkAdd(debts);

      await queueChange(
        "products",
        products.map((p) => p.id),
      );
      await queueChange(
        "customers",
        customers.map((c) => c.id),
      );
      await queueChange(
        "sales",
        sales.map((s) => s.id),
      );
      await queueChange(
        "stockMovements",
        movements.map((m) => m.id),
      );
      await queueChange(
        "debtEntries",
        debts.map((d) => d.id),
      );
    },
  );
}
