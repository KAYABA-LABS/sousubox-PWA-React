import { describe, expect, it } from "vitest";
import { lifelinesFor, reinstatedMember, relockPlan, safetyNetScale } from "@/lib/groupPoolRelock";
import type { PoolDetailsResponse } from "@/lib/api";

const details = (members: PoolDetailsResponse["members"], extra: Partial<PoolDetailsResponse> = {}): PoolDetailsResponse => ({
  id: "p1",
  status: "ACTIVE",
  contributionAmount: 20,
  payoutIntervalDays: 7,
  contributionLifelines: 3,
  members,
  ...extra,
});

describe("reinstatedMember", () => {
  it("finds me only when ACTIVE with everDefaultedAt", () => {
    const me = { userId: "u1", status: "ACTIVE", everDefaultedAt: "2026-10-01", securityReserve: 0, contributionLifeline: 0 };
    expect(reinstatedMember(details([me]), "u1")).toBe(me);
    expect(reinstatedMember(details([{ ...me, everDefaultedAt: null }]), "u1")).toBeNull();
    expect(reinstatedMember(details([{ ...me, status: "DEFAULTED" }]), "u1")).toBeNull();
    expect(reinstatedMember(details([me]), "someone-else")).toBeNull();
  });
});

describe("relockPlan", () => {
  it("allows up to 3 × daily × scale minus the current reserve", () => {
    const plan = relockPlan(details([]), { userId: "u1", status: "ACTIVE", securityReserve: 10, contributionLifeline: 1 })!;
    expect(plan).toEqual({ unit: 20, maxAmount: 50, lifelineRoom: 2 });
    // Same rounding as the backend: amount / unit is rounded to 2 decimals before flooring.
    expect(lifelinesFor(19.8, plan)).toBe(0);
    expect(lifelinesFor(19.99, plan)).toBe(1);
    expect(lifelinesFor(40, plan)).toBe(2);
    expect(lifelinesFor(50, plan)).toBe(2);
  });

  it("scales the unit for intervals over a week", () => {
    expect(safetyNetScale(14)).toBe(2);
    const plan = relockPlan(details([], { payoutIntervalDays: 14 }), { userId: "u1", status: "ACTIVE" })!;
    expect(plan.unit).toBe(40);
    expect(plan.maxAmount).toBe(120);
  });
});
