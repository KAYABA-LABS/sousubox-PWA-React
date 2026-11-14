import { describe, expect, it } from "vitest";
import { redemptionBreakdown } from "@/lib/debt";

describe("redemptionBreakdown", () => {
  it("adds the 12.5% premium", () => {
    expect(redemptionBreakdown(100)).toEqual({ owed: 100, premium: 12.5, total: 112.5 });
    expect(redemptionBreakdown(33.33)).toEqual({ owed: 33.33, premium: 4.17, total: 37.5 });
  });

  it("prefers the API's redemptionAmountDue", () => {
    expect(redemptionBreakdown(100, 112.51).total).toBe(112.51);
  });

  it("is zero when nothing is owed", () => {
    expect(redemptionBreakdown(0)).toEqual({ owed: 0, premium: 0, total: 0 });
  });
});
