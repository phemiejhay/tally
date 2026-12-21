import { describe, expect, it } from "vitest";
import { shouldApply } from "./merge";

describe("shouldApply", () => {
  it("accepts a record this device has never seen", () => {
    expect(shouldApply(true, undefined, { updatedAt: 5 })).toBe(true);
    expect(shouldApply(false, undefined, { updatedAt: 5 })).toBe(true);
  });

  it("never rewrites a ledger row that already exists", () => {
    expect(shouldApply(false, { updatedAt: 1 }, { updatedAt: 99 })).toBe(false);
  });

  it("lets the newer edit win for products and customers", () => {
    expect(shouldApply(true, { updatedAt: 10 }, { updatedAt: 20 })).toBe(true);
    expect(shouldApply(true, { updatedAt: 20 }, { updatedAt: 10 })).toBe(false);
  });

  it("takes the server copy on an exact tie, so devices converge", () => {
    expect(shouldApply(true, { updatedAt: 10 }, { updatedAt: 10 })).toBe(true);
  });
});
