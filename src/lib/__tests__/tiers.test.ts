import { describe, expect, it } from "vitest";
import { compareTiers, nextReputationTier, normalizeTier, TIER_MAX_POOLS, TIER_ORDER } from "@/lib/tiers";

describe("tiers", () => {
  it("orders Silver < Gold < Platinum with limits 3 / 5 / 10", () => {
    expect(TIER_ORDER).toEqual(["SILVER", "GOLD", "PLATINUM"]);
    expect(TIER_ORDER.map((t) => TIER_MAX_POOLS[t])).toEqual([3, 5, 10]);
    expect(compareTiers("gold", "PLATINUM")).toBeLessThan(0);
    expect(compareTiers("Gold", "silver")).toBeGreaterThan(0);
  });

  it("promotes by reputation only up to Gold", () => {
    expect(nextReputationTier("SILVER")).toBe("GOLD");
    expect(nextReputationTier("GOLD")).toBeNull();
    expect(nextReputationTier("PLATINUM")).toBeNull();
  });

  it("treats unknown tiers as Silver", () => {
    expect(normalizeTier(undefined)).toBe("SILVER");
    expect(normalizeTier("BRONZE")).toBe("SILVER");
  });
});
