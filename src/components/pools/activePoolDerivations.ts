import type { ActivePoolContributionEntry, ActivePoolDetails, ActivePoolPayoutEntry } from "@/lib/api";

export type ContributionRingStatus = "paid" | "pending" | "overdue";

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
  if (status.includes("OVERDUE") || status.includes("LATE") || status.includes("DEFAULT")) return "overdue";
  return "pending";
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

/**
 * One entry per member for the current cycle, for the avatar strip. A member
 * can owe several rows per cycle, so this shows their next unpaid row, or
 * their last row when everything is paid.
 */
export function currentCycleMemberStatuses(details: ActivePoolDetails): ActivePoolContributionEntry[] {
  const byUser = new Map<string, ActivePoolContributionEntry[]>();
  for (const entry of details.contributionTimeline) {
    if (entry.cycleNumber !== details.currentCycle) continue;
    byUser.set(entry.user.id, [...(byUser.get(entry.user.id) ?? []), entry]);
  }
  return [...byUser.values()].map((rows) => {
    const sorted = [...rows].sort((a, b) => a.dayNumber - b.dayNumber);
    return sorted.find((row) => !row.completed) ?? sorted[sorted.length - 1];
  });
}

export interface CompletedCycleGroup {
  cycleNumber: number;
  entries: ActivePoolContributionEntry[];
}

/**
 * One row per completed cycle (cycleNumber < currentCycle). Within a row,
 * completed entries come first (preserving backend array order), then
 * non-completed entries. This is a best-effort proxy for "who paid first" —
 * true chronological order needs a backend paidAt-style timestamp that
 * doesn't exist yet.
 */
export function groupCompletedCycles(details: ActivePoolDetails): CompletedCycleGroup[] {
  const byCycle = new Map<number, ActivePoolContributionEntry[]>();
  for (const entry of details.contributionTimeline) {
    if (entry.cycleNumber >= details.currentCycle) continue;
    const list = byCycle.get(entry.cycleNumber) ?? [];
    list.push(entry);
    byCycle.set(entry.cycleNumber, list);
  }
  return [...byCycle.entries()]
    .sort(([a], [b]) => a - b)
    .map(([cycleNumber, entries]) => ({
      cycleNumber,
      entries: [...entries.filter((e) => e.completed), ...entries.filter((e) => !e.completed)],
    }));
}

/** Sorted passthrough of payoutTimeline — kept as its own function so callers have one import surface. */
export function payoutRows(details: ActivePoolDetails): ActivePoolPayoutEntry[] {
  return [...details.payoutTimeline].sort((a, b) => a.cycleNumber - b.cycleNumber);
}
