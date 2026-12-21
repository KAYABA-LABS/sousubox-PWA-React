import type {
  ActivePoolContributionEntry,
  ActivePoolDetails,
  ActivePoolPayoutEntry,
  PayoutStatus,
  PoolMemberRef,
  GroupPoolTransparency,
} from "@/lib/api";

/** "uncovered": a defaulted member's day the group pool's guarantee couldn't cover yet. */
export type ContributionRingStatus = "paid" | "pending" | "overdue" | "uncovered";

/**
 * Defensive status→ring-color mapping. Exact `cycleStatus` enum values from
 * the backend aren't confirmed, so `completed` is trusted for "paid" and
 * `cycleStatus` is only pattern-matched (case-insensitively) for lateness
 * keywords. Single place to fix once real `cycleStatus` values are confirmed
 * against the live API.
 */
export function contributionRingStatus(
  entry: Pick<ActivePoolContributionEntry, "completed" | "cycleStatus">
): ContributionRingStatus {
  if (entry.completed) return "paid";
  const status = (entry.cycleStatus || "").toUpperCase();
  if (status === "UNCOVERED") return "uncovered";
  if (status.includes("OVERDUE") || status.includes("LATE") || status.includes("DEFAULT")) return "overdue";
  return "pending";
}

/** One member's combined status for a cycle (contributions are daily, so a cycle has many entries per member). */
export interface MemberCycleStatus {
  user: PoolMemberRef;
  isMine: boolean;
  /** Worst day wins: uncovered > overdue > pending > paid. */
  status: ContributionRingStatus;
  /** Days this member has paid in the cycle. */
  paidDays: number;
  /** Days in the cycle (payout interval), or the most entries any member has when the interval is unknown. */
  totalDays: number;
}

const STATUS_SEVERITY: Record<ContributionRingStatus, number> = { paid: 0, pending: 1, overdue: 2, uncovered: 3 };

/**
 * Collapse one cycle's daily entries into one row per member, in first-seen order.
 * `cycleDays` is the pool's payout interval; without it, falls back to the most
 * entries any member has in the cycle.
 */
export function collapseByMember(entries: ActivePoolContributionEntry[], cycleDays?: number): MemberCycleStatus[] {
  const byUser = new Map<string, { user: PoolMemberRef; isMine: boolean; status: ContributionRingStatus; paidDays: number; count: number }>();
  for (const entry of entries) {
    const status = contributionRingStatus(entry);
    const row = byUser.get(entry.user.id);
    if (!row) {
      byUser.set(entry.user.id, { user: entry.user, isMine: entry.isMine, status, paidDays: entry.completed ? 1 : 0, count: 1 });
      continue;
    }
    row.count += 1;
    if (entry.completed) row.paidDays += 1;
    if (entry.isMine) row.isMine = true;
    if (STATUS_SEVERITY[status] > STATUS_SEVERITY[row.status]) row.status = status;
  }
  const rows = [...byUser.values()];
  const fallbackDays = rows.reduce((max, r) => Math.max(max, r.count), 0);
  const totalDays = cycleDays && cycleDays > 0 ? cycleDays : fallbackDays;
  return rows.map(({ user, isMine, status, paidDays }) => ({ user, isMine, status, paidDays, totalDays }));
}

/** Current-cycle member statuses for the avatar strip, one per member. Never reads details.members. */
export function currentCycleMemberStatuses(details: ActivePoolDetails, cycleDays?: number): MemberCycleStatus[] {
  return collapseByMember(
    details.contributionTimeline.filter((e) => e.cycleNumber === details.currentCycle),
    cycleDays
  );
}

export interface MemberContributionProgress {
  paid: number;
  total: number;
}

/** Paid and total contribution counts per member across the whole pool schedule (daily, weekly or monthly). */
export function memberContributionProgress(details: ActivePoolDetails): Map<string, MemberContributionProgress> {
  const progress = new Map<string, MemberContributionProgress>();
  for (const entry of details.contributionTimeline) {
    const current = progress.get(entry.user.id) ?? { paid: 0, total: 0 };
    current.total += 1;
    if (entry.completed) current.paid += 1;
    progress.set(entry.user.id, current);
  }
  return progress;
}

export interface CompletedCycleGroup {
  cycleNumber: number;
  members: MemberCycleStatus[];
}

/**
 * One row per completed cycle (cycleNumber < currentCycle), one member per
 * avatar. Fully paid members come first (preserving backend array order),
 * then the rest — a best-effort proxy for "who paid first" until the backend
 * exposes a paidAt-style timestamp.
 */
export function groupCompletedCycles(details: ActivePoolDetails, cycleDays?: number): CompletedCycleGroup[] {
  const byCycle = new Map<number, ActivePoolContributionEntry[]>();
  for (const entry of details.contributionTimeline) {
    if (entry.cycleNumber >= details.currentCycle) continue;
    const list = byCycle.get(entry.cycleNumber) ?? [];
    list.push(entry);
    byCycle.set(entry.cycleNumber, list);
  }
  return [...byCycle.entries()]
    .sort(([a], [b]) => a - b)
    .map(([cycleNumber, entries]) => {
      const members = collapseByMember(entries, cycleDays);
      return {
        cycleNumber,
        members: [...members.filter((m) => m.status === "paid"), ...members.filter((m) => m.status !== "paid")],
      };
    });
}

/**
 * Per-cycle payout status for group pools. `payoutTimeline[].completed` is
 * false for held payouts, so HOLD/FAILED come from the transparency timeline.
 */
export function payoutStatusMap(transparency: Pick<GroupPoolTransparency, "payoutTimeline"> | null | undefined) {
  return new Map<number, PayoutStatus>((transparency?.payoutTimeline ?? []).map((p) => [p.cycleNumber, p.status]));
}

/** Sorted passthrough of payoutTimeline — kept as its own function so callers have one import surface. */
export function payoutRows(details: ActivePoolDetails): ActivePoolPayoutEntry[] {
  return [...details.payoutTimeline].sort((a, b) => a.cycleNumber - b.cycleNumber);
}
