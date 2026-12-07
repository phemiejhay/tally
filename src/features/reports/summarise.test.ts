import { describe, expect, it } from "vitest";
import { lastDays } from "../../lib/dates";
import { bestSellers, totalsByDay } from "./summarise";
import type { Sale } from "../../types";

const HOUR = 60 * 60 * 1000;

function makeSale(
  createdAt: number,
  totalKobo: number,
  items: Sale["items"] = [],
): Sale {
  return {
    id: String(createdAt) + totalKobo,
    shopId: "test",
    updatedAt: createdAt,
    customerId: null,
    items,
    totalKobo,
    paidKobo: totalKobo,
    createdAt,
    createdBy: "test",
  };
}

describe("totalsByDay", () => {
  it("adds up the sales that fall on the same day", () => {
    const days = lastDays(3);
    const sales = [
      makeSale(days[1] + 12 * HOUR, 1000),
      makeSale(days[1] + 13 * HOUR, 500),
      makeSale(days[2] + 9 * HOUR, 200),
    ];
    expect(totalsByDay(sales, days)).toEqual([0, 1500, 200]);
  });

  it("ignores sales outside the range", () => {
    const days = lastDays(3);
    const tooOld = makeSale(days[0] - 5 * HOUR, 999);
    expect(totalsByDay([tooOld], days)).toEqual([0, 0, 0]);
  });
});

describe("bestSellers", () => {
  it("orders products by units sold and totals the revenue", () => {
    const sales = [
      makeSale(1, 0, [
        { productId: "rice", qty: 2, unitPriceKobo: 1000 },
        { productId: "beans", qty: 5, unitPriceKobo: 100 },
      ]),
      makeSale(2, 0, [{ productId: "rice", qty: 1, unitPriceKobo: 1000 }]),
    ];

    expect(bestSellers(sales)).toEqual([
      { productId: "beans", qty: 5, revenueKobo: 500 },
      { productId: "rice", qty: 3, revenueKobo: 3000 },
    ]);
  });

  it("respects the limit", () => {
    const sale = makeSale(1, 0, [
      { productId: "a", qty: 3, unitPriceKobo: 1 },
      { productId: "b", qty: 2, unitPriceKobo: 1 },
      { productId: "c", qty: 1, unitPriceKobo: 1 },
    ]);
    expect(bestSellers([sale], 2).map((b) => b.productId)).toEqual(["a", "b"]);
  });
});
