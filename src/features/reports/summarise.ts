import { startOfDay } from "../../lib/dates";
import type { Sale } from "../../types";

// Total sold on each of the given days (same order as `days`)
export function totalsByDay(sales: Sale[], days: number[]): number[] {
  const totals = new Map<number, number>(days.map((d) => [d, 0]));

  for (const sale of sales) {
    const day = startOfDay(sale.createdAt);
    if (totals.has(day))
      totals.set(day, (totals.get(day) ?? 0) + sale.totalKobo);
  }

  return days.map((d) => totals.get(d) ?? 0);
}

export interface BestSeller {
  productId: string;
  qty: number;
  revenueKobo: number;
}

// Products ordered by how many units were sold
export function bestSellers(sales: Sale[], limit = 5): BestSeller[] {
  const totals = new Map<string, { qty: number; revenueKobo: number }>();

  for (const sale of sales) {
    for (const item of sale.items) {
      const current = totals.get(item.productId) ?? { qty: 0, revenueKobo: 0 };
      totals.set(item.productId, {
        qty: current.qty + item.qty,
        revenueKobo: current.revenueKobo + item.qty * item.unitPriceKobo,
      });
    }
  }

  return [...totals]
    .map(([productId, v]) => ({ productId, ...v }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit);
}
