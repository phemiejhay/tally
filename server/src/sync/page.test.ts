import { describe, expect, it } from "vitest";
import { takePage } from "./page.js";

describe("takePage", () => {
  it("orders rows from different tables by server number", () => {
    const rows = [
      { seq: 12, item: "sale" },
      { seq: 10, item: "product" },
      { seq: 11, item: "movement" },
    ];
    const { page, cursor, more } = takePage(rows, 10, 0);
    expect(page).toEqual(["product", "movement", "sale"]);
    expect(cursor).toBe(12);
    expect(more).toBe(false);
  });

  it("cuts at the limit, sets the cursor to the last row returned, and says there is more", () => {
    const rows = [1, 2, 3, 4, 5].map((n) => ({ seq: n, item: n }));
    const { page, cursor, more } = takePage(rows, 3, 0);
    expect(page).toEqual([1, 2, 3]);
    expect(cursor).toBe(3);
    expect(more).toBe(true);
  });

  it("keeps the old cursor when there is nothing new", () => {
    expect(takePage([], 10, 42)).toEqual({ page: [], cursor: 42, more: false });
  });
});
