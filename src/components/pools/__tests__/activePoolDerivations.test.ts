import { describe, expect, it } from "vitest";
import {
  collapseByMember,
  contributionRingStatus,
  currentCycleMemberStatuses,
  groupCompletedCycles,
  payoutStatusMap,
} from "@/components/pools/activePoolDerivations";
import type { ActivePoolContributionEntry, ActivePoolDetails, PoolMemberRef } from "@/lib/api";
import { poolHref } from "@/lib/pool-format";

describe("contributionRingStatus", () => {
  it.each([
    [{ completed: true, cycleStatus: "COMPLETED_LATE" }, "paid"],
    [{ completed: false, cycleStatus: "UNCOVERED" }, "uncovered"],
    [{ completed: false, cycleStatus: "uncovered" }, "uncovered"],
    [{ completed: false, cycleStatus: "MISSED" }, "pending"],
    [{ completed: false, cycleStatus: "COMPLETED_LATE" }, "overdue"],
    [{ completed: false, cycleStatus: "PENDING" }, "pending"],
  ] as const)("%j → %s", (entry, expected) => {
    expect(contributionRingStatus(entry)).toBe(expected);
  });
});

describe("payoutStatusMap", () => {
  it("indexes the transparency timeline by cycle", () => {
    const map = payoutStatusMap({
      payoutTimeline: [
        { cycleNumber: 1, recipient: "", photoUrl: null, isMe: false, expectedPayoutDate: "2026-10-01", status: "COMPLETED" },
        { cycleNumber: 2, recipient: "", photoUrl: null, isMe: true, expectedPayoutDate: "2026-10-08", status: "HOLD" },
        { cycleNumber: 3, recipient: "", photoUrl: null, isMe: false, expectedPayoutDate: "2026-10-15", status: "FAILED" },
      ],
    });
    expect(map.get(2)).toBe("HOLD");
    expect(map.get(3)).toBe("FAILED");
    expect(map.get(4)).toBeUndefined();
  });

  it("is empty without transparency (template pools)", () => {
    expect(payoutStatusMap(null).size).toBe(0);
  });
});

describe("poolHref", () => {
  it("routes by origin", () => {
    expect(poolHref("p1", { origin: "GROUP" }, "active")).toBe("/pools/p1?type=active");
    expect(poolHref("p1", { origin: "TEMPLATE" }, "joined")).toBe("/pools/p1?type=joined");
    expect(poolHref("p1", undefined, "active")).toBe("/pools/p1?type=active");
  });
});

const member = (id: string): PoolMemberRef => ({ id, username: id, firstName: id, lastName: "", photoUrl: null });
const day = (
  user: PoolMemberRef,
  cycleNumber: number,
  completed: boolean,
  cycleStatus = completed ? "COMPLETED_ON_TIME" : "PENDING"
): ActivePoolContributionEntry => ({
  cycleNumber,
  dayNumber: 1,
  dueDate: "2026-10-13T00:00:00.000Z",
  user,
  amount: 20,
  cycleStatus,
  completed,
  isMine: user.id === "me",
  prepaid: false,
});

describe("collapseByMember", () => {
  const ama = member("ama");
  const me = member("me");

  it("returns one row per member with paid days out of the interval", () => {
    const rows = collapseByMember(
      [day(ama, 1, true), day(me, 1, true), day(ama, 1, true), day(me, 1, false), day(ama, 1, true)],
      7
    );
    expect(rows.map((r) => [r.user.id, r.paidDays, r.totalDays, r.status])).toEqual([
      ["ama", 3, 7, "paid"],
      ["me", 1, 7, "pending"],
    ]);
    expect(rows[1].isMine).toBe(true);
  });

  it("worst day wins", () => {
    const [row] = collapseByMember([day(ama, 1, true), day(ama, 1, false, "UNCOVERED"), day(ama, 1, false, "COMPLETED_LATE")]);
    expect(row.status).toBe("uncovered");
  });

  it("falls back to the most entries any member has when the interval is unknown", () => {
    const rows = collapseByMember([day(ama, 1, true), day(ama, 1, true), day(me, 1, true)]);
    expect(rows.map((r) => r.totalDays)).toEqual([2, 2]);
  });
});

describe("cycle derivations collapse daily entries", () => {
  const ama = member("ama");
  const me = member("me");
  const details = {
    currentCycle: 2,
    contributionTimeline: [
      day(me, 1, false, "MISSED"),
      day(ama, 1, true),
      day(me, 1, true),
      day(ama, 1, true),
      day(ama, 2, true),
      day(me, 2, false),
      day(ama, 2, false),
    ],
  } as unknown as ActivePoolDetails;

  it("current cycle has one entry per member", () => {
    expect(currentCycleMemberStatuses(details, 7).map((m) => [m.user.id, m.paidDays])).toEqual([
      ["ama", 1],
      ["me", 0],
    ]);
  });

  it("completed cycles list fully paid members first", () => {
    const [cycle1] = groupCompletedCycles(details, 2);
    expect(cycle1.members.map((m) => [m.user.id, m.status, m.paidDays])).toEqual([
      ["ama", "paid", 2],
      ["me", "pending", 1],
    ]);
  });
});
