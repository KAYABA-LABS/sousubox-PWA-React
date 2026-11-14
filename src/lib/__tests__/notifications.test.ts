import { describe, expect, it } from "vitest";
import { notificationHref, notificationVisual } from "@/lib/notifications";

const n = (target: string | null, params: Record<string, string> = {}, templateKey: string | null = null) => ({
  templateKey,
  action: target ? { label: "Open", target, params } : null,
});

describe("notificationHref", () => {
  it("opens support threads by ticketId", () => {
    expect(notificationHref(n("SUPPORT_TICKET", { ticketId: "t1" }))).toBe("/support/t1");
    expect(notificationHref(n("SUPPORT_TICKET"))).toBe("/support");
  });

  it("opens pools, and the group pool page for order acceptance and swaps", () => {
    expect(notificationHref(n("POOL", { poolId: "p1" }))).toBe("/pools/p1");
    expect(notificationHref(n("GROUP_POOL", { poolId: "g1" }))).toBe("/pools/group/g1");
    expect(notificationHref(n("GROUP_POOL_ORDER", { poolId: "g1" }, "group_pool.order_acceptance_reminder"))).toBe("/pools/group/g1");
    expect(notificationHref(n("GROUP_POOL_REQUESTS", { poolId: "g1" }))).toBe("/moderator/pools/g1?tab=requests");
    expect(notificationHref(n("MODERATOR_POOL", { poolId: "g1" }))).toBe("/moderator/pools/g1");
  });

  it("sends debt targets to the debts page", () => {
    expect(notificationHref(n("POOL_DEBT"))).toBe("/pools/debts");
    expect(notificationHref(n("GROUP_POOL_DEBTS"))).toBe("/pools/debts");
  });

  it("falls back to the inbox for unknown or missing targets", () => {
    expect(notificationHref(n("SOMETHING_NEW"))).toBe("/inbox");
    expect(notificationHref(n(null))).toBe("/inbox");
  });
});

describe("notificationVisual", () => {
  it("has specific icons for the business-decision notifications", () => {
    expect(notificationVisual({ templateKey: "pool.paused", priority: "HIGH" })).toEqual(["pause", "amber"]);
    expect(notificationVisual({ templateKey: "pool.payout_debt_deducted", priority: "MEDIUM" })).toEqual(["debt", "amber"]);
    expect(notificationVisual({ templateKey: "group_pool.bond_low", priority: "HIGH" })).toEqual(["warning", "red"]);
    expect(notificationVisual({ templateKey: "account.tier_changed", priority: "MEDIUM" })[0]).toBe("tier");
    expect(notificationVisual({ templateKey: "support.ticket_replied", priority: "MEDIUM" })[0]).toBe("support");
  });

  it("falls back by prefix, then by priority", () => {
    expect(notificationVisual({ templateKey: "group_pool.swap_expired", priority: "LOW" })[0]).toBe("swap");
    expect(notificationVisual({ templateKey: null, priority: "CRITICAL" })).toEqual(["warning", "red"]);
    expect(notificationVisual({ templateKey: "x.unknown", priority: "LOW" })).toEqual(["bell", "gray"]);
  });
});
