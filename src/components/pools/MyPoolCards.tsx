import Link from "next/link";
import { Badge, type BadgeTone } from "@/components/ds";
import type { ActivePoolListItem, JoinedPoolListItem } from "@/lib/api";
import { daysUntil, formatGHS, formatShortDate, humanizeEnum } from "@/lib/format";
import { poolHref, shortPoolName } from "@/lib/pool-format";
import { SegmentMeter } from "./SegmentMeter";

/** The backend reports the member's current contribution separately from pool status. */
export function activeStatus(pool: ActivePoolListItem): { tone: BadgeTone; label: string } {
  const status = pool.contributionStatus?.toUpperCase();
  if (status === "PENDING") {
    const days = daysUntil(pool.nextContributionDue);
    if (days !== null && days < 0) return { tone: "danger", label: "Overdue" };
    if (days !== null && days <= 3) return { tone: "warning", label: "Due soon" };
    return { tone: "warning", label: "Payment due" };
  }
  if (status === "COMPLETED_EARLY" || status === "COMPLETED_ON_TIME" || status === "COMPLETED_LATE") {
    return { tone: "success", label: "Paid" };
  }
  if (status === "MISSED") return { tone: "danger", label: "Missed" };
  if (status === "UNCOVERED") return { tone: "danger", label: "Uncovered" };
  return { tone: "neutral", label: "Status unavailable" };
}

const cardClass =
  "group flex h-full min-w-0 flex-col justify-between gap-6 rounded-sb-card border border-sb-line bg-sb-surface p-5 shadow-sb-card transition-[box-shadow,border-color] hover:border-sb-brand-500 hover:shadow-sb-pop focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-500 sm:p-6";

/** Shared pool identity and status. */
function CardTop({ name, tone, label, secondary }: { name: string; tone: BadgeTone; label: string; secondary?: { tone: BadgeTone; label: string } }) {
  return (
    <span className="flex flex-col items-start gap-4">
      <span className="flex flex-wrap gap-2">
        <Badge tone={tone} dot>{label}</Badge>
        {secondary && <Badge tone={secondary.tone} dot>{secondary.label}</Badge>}
      </span>
      <span className="block text-[17px] leading-snug font-semibold text-balance text-sb-ink">{shortPoolName(name)}</span>
    </span>
  );
}

/** A pool the user is contributing to now. */
export function ActivePoolCard({ pool }: { pool: ActivePoolListItem }) {
  const status = activeStatus(pool);
  const poolStatus = pool.status?.toUpperCase();
  const lifecycle: { tone: BadgeTone; label: string } = poolStatus === "PAUSED"
    ? { tone: "warning", label: "Payouts paused" }
    : poolStatus === "ACTIVE" ? { tone: "success", label: "Active" } : { tone: "neutral", label: pool.status ? humanizeEnum(pool.status) : "Status unavailable" };
  const due = formatShortDate(pool.nextContributionDue);
  return (
    <Link href={poolHref(pool.id, pool.template, "active")} className={cardClass}>
      <CardTop name={pool.template.name} tone={lifecycle.tone} label={lifecycle.label} secondary={status} />
      <span className="block border-t border-sb-line pt-4">
        <span className="flex flex-wrap justify-between gap-x-4 gap-y-3">
          <span><span className="block text-[12px] text-sb-ink-2">Contribution per cycle</span><span className="mt-1 block text-[16px] font-semibold text-sb-ink tabular">{formatGHS(pool.contributionAmount, true)}</span></span>
          <span><span className="block text-[12px] text-sb-ink-2">Next contribution</span><span className="mt-1 block text-[16px] font-semibold text-sb-ink">{due ?? "—"}</span></span>
        </span>
        <span className="mt-5 block">
          <span className="block text-[13px] text-sb-ink-2">Cycle <span className="font-semibold text-sb-ink tabular">{pool.currentCycle}</span> of <span className="tabular">{pool.totalCycles}</span></span>
          <SegmentMeter className="mt-2" filled={pool.currentCycle} total={pool.totalCycles} label={`Cycle ${pool.currentCycle} of ${pool.totalCycles}`} />
        </span>
      </span>
    </Link>
  );
}

/** A pool the user has joined that hasn't started yet; the meter shows its seats filling. */
export function JoinedPoolCard({ pool }: { pool: JoinedPoolListItem }) {
  const max = pool.template?.maxMembers ?? pool.currentMemberCount + pool.spotsRemaining;
  const terms = [formatGHS(pool.contributionAmount, true), humanizeEnum(pool.frequency).toLowerCase() || "a day"].join(" · ");
  return (
    <Link href={poolHref(pool.id, pool.template, "joined")} className={cardClass}>
      <CardTop name={pool.template.name} tone="info" label="Forming" />
      <span className="block border-t border-sb-line pt-4">
        <span className="flex flex-wrap justify-between gap-x-4 gap-y-3">
          <span><span className="block text-[12px] text-sb-ink-2">Contribution</span><span className="mt-1 block text-[16px] font-semibold text-sb-ink tabular">{terms}</span></span>
          <span><span className="block text-[12px] text-sb-ink-2">Payout</span><span className="mt-1 block text-[16px] font-semibold text-sb-ink tabular">{formatGHS(pool.payoutAmount)}</span></span>
        </span>
        <span className="mt-5 block">
          <span className="block text-[13px] text-sb-ink-2">
            <span className="font-semibold text-sb-ink tabular">{pool.currentMemberCount}</span> of <span className="tabular">{max}</span> seats filled
          </span>
          <SegmentMeter className="mt-2" filled={pool.currentMemberCount} total={max} label={`${pool.currentMemberCount} of ${max} seats filled`} />
        </span>
      </span>
    </Link>
  );
}
