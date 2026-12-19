import { describe, expect, it } from "vitest";
import { prepareChange, type Caller } from "./prepare.js";

const NOW = 1_800_000_000_000;
const DAY = 24 * 60 * 60 * 1000;
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const owner: Caller = { userId: id(900), shopId: id(901), role: "owner" };
const staff: Caller = { ...owner, role: "staff" };

const product = (extra = {}) => ({
  id: id(1),
  name: "Rice, 5 kg",
  priceKobo: 950000,
  lowStockAt: 5,
  updatedAt: NOW,
  ...extra,
});
const sale = (extra = {}) => ({
  id: id(2),
  customerId: null,
  items: [{ productId: id(1), qty: 2, unitPriceKobo: 1000 }],
  totalKobo: 2000,
  paidKobo: 2000,
  createdAt: NOW,
  updatedAt: NOW,
  ...extra,
});

describe("prepareChange", () => {
  it("accepts a valid product and uses the shop from the token", () => {
    const result = prepareChange(
      "products",
      product({ shopId: "some-other-shop" }),
      owner,
      NOW,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.values[1]).toBe(owner.shopId);
    expect(result.values).not.toContain("some-other-shop");
    expect(result.sql).toContain("do update");
  });

  it("rejects an unknown table and a bad id", () => {
    expect(prepareChange("users", product(), owner, NOW).ok).toBe(false);
    expect(
      prepareChange("products", product({ id: "nope" }), owner, NOW).ok,
    ).toBe(false);
  });

  it("rejects times in the future", () => {
    const result = prepareChange(
      "products",
      product({ updatedAt: NOW + 2 * DAY }),
      owner,
      NOW,
    );
    expect(result.ok).toBe(false);
  });

  it("stops staff changing products, but lets them add customers without editing", () => {
    expect(prepareChange("products", product(), staff, NOW).ok).toBe(false);

    const customer = { id: id(3), name: "Ada", updatedAt: NOW };
    const result = prepareChange("customers", customer, staff, NOW);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.sql.endsWith("do nothing")).toBe(true);
  });

  it("checks that a sale total matches its items, and records the user from the token", () => {
    expect(
      prepareChange(
        "sales",
        sale({ totalKobo: 999, paidKobo: 999 }),
        owner,
        NOW,
      ).ok,
    ).toBe(false);

    const ok = prepareChange(
      "sales",
      sale({ createdBy: "spoofed" }),
      owner,
      NOW,
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.values[7]).toBe(owner.userId);
      expect(ok.sql.endsWith("do nothing")).toBe(true);
    }
  });

  it("needs a customer when a sale is not fully paid", () => {
    const unpaid = sale({ paidKobo: 0 });
    expect(prepareChange("sales", unpaid, owner, NOW).ok).toBe(false);
    expect(
      prepareChange("sales", { ...unpaid, customerId: id(3) }, owner, NOW).ok,
    ).toBe(true);
  });

  it("enforces the signs on stock and debt entries", () => {
    const move = {
      id: id(4),
      productId: id(1),
      delta: -2,
      reason: "sale",
      createdAt: NOW,
      updatedAt: NOW,
    };
    expect(prepareChange("stockMovements", move, staff, NOW).ok).toBe(true);
    expect(
      prepareChange("stockMovements", { ...move, delta: 2 }, owner, NOW).ok,
    ).toBe(false);
    expect(
      prepareChange(
        "stockMovements",
        { ...move, delta: 5, reason: "restock" },
        staff,
        NOW,
      ).ok,
    ).toBe(false);

    const pay = {
      id: id(5),
      customerId: id(3),
      amountKobo: -500,
      reason: "payment",
      createdAt: NOW,
      updatedAt: NOW,
    };
    expect(prepareChange("debtEntries", pay, staff, NOW).ok).toBe(true);
    expect(
      prepareChange("debtEntries", { ...pay, amountKobo: 500 }, owner, NOW).ok,
    ).toBe(false);
  });
});
