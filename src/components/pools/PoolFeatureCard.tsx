import Link from "next/link";
import { Badge } from "@/components/ds";
import type { DiscoverPool } from "@/lib/api";
import { formatGHS, humanizeEnum } from "@/lib/format";
import { perPeriod, shortPoolName, poolBadge } from "@/lib/pool-format";
import { SegmentMeter } from "./SegmentMeter";

interface PoolFeatureCardProps {
  pool: DiscoverPool;
  /** When set, the card opens the pool in place instead of linking to Pools. */
  onSelect?: (pool: DiscoverPool) => void;
}

const cardClass =
  "group flex h-full w-full min-w-0 flex-col justify-between gap-6 rounded-sb-card border border-sb-line bg-sb-surface p-5 text-left shadow-sb-card transition-[box-shadow,border-color] hover:border-sb-brand-500 hover:shadow-sb-pop focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-500 sm:p-6";

/** Tappable card for a joinable pool ("Popular Pools", "Open pools"): what it costs per day, seats left and the payout. */
export function PoolFeatureCard({ pool, onSelect }: PoolFeatureCardProps) {
  const name = pool.template?.name ?? "Savings pool";
  const members = pool.template?.maxMembers ?? pool.currentMemberCount + pool.spotsRemaining;
  const full = pool.spotsRemaining <= 0;
  const body = (
    <>
      <span className="flex flex-col items-start gap-4">
        <span className="flex flex-wrap gap-2"><Badge tone="info" dot>{full ? "Full" : "Open to join"}</Badge>{poolBadge(pool.template) && <Badge tone="neutral">{poolBadge(pool.template)}</Badge>}</span>
        <span className="block">
          <span className="block text-[17px] leading-snug font-semibold text-balance text-sb-ink">{shortPoolName(name)}</span>
          <span className="mt-1.5 block text-[15px] font-semibold text-sb-ink tabular">
            {formatGHS(pool.contributionAmount)} {perPeriod(pool.frequency)} · {members} members
          </span>
        </span>
      </span>
      <span className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-sb-line pt-4">
        <span className="min-w-[120px] flex-1">
          <span className="block text-[14px] text-sb-ink-2">
            {full ? (
              "Full"
            ) : (
              <>
                <span className="font-semibold text-sb-ink tabular">{pool.spotsRemaining}</span> {pool.spotsRemaining === 1 ? "seat" : "seats"} left
              </>
            )}
          </span>
          <SegmentMeter className="mt-2.5" filled={pool.currentMemberCount} total={members} label={`${pool.currentMemberCount} of ${members} seats filled`} />
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-[12px] text-sb-ink-2">Payout</span>
          <span className="mt-0.5 block text-[16px] font-semibold text-sb-ink tabular">{formatGHS(pool.payoutAmount)}</span>
        </span>
      </span>
    </>
  );
  if (onSelect) {
    return (
      <button type="button" onClick={() => onSelect(pool)} className={cardClass}>
        {body}
      </button>
    );
  }
  return (
    <Link href={`/pools?tab=discover&pool=${pool.id}`} className={cardClass}>
      {body}
    </Link>
  );
}
