import { formatGHS } from "@/lib/format";
import { SegmentMeter } from "./SegmentMeter";

interface PoolCycleHeroCardProps {
  /** Label such as "Gold Tier" or "Group"; hidden when null. */
  badge?: string | null;
  cyclePot: { currency: string; amount: number };
  contributionAmount: number | null;
  currentCycle: number;
  totalCycles: number;
  daysLeftInCycle: number | null;
}

/** "Payout in 3 days" from the backend's countdown to the next payout. */
function payoutCountdown(days: number | null) {
  if (days === null) return null;
  if (days <= 0) return "Payout today";
  return `Payout in ${days} ${days === 1 ? "day" : "days"}`;
}

/** Where the pool is in its rotation: the cycle meter, this cycle's pot and the member's share of it. */
export function PoolCycleHeroCard({ badge, cyclePot, contributionAmount, currentCycle, totalCycles, daysLeftInCycle }: PoolCycleHeroCardProps) {
  const countdown = payoutCountdown(daysLeftInCycle);
  const pot = cyclePot.currency === "GHS" ? formatGHS(cyclePot.amount) : `${cyclePot.currency} ${cyclePot.amount.toLocaleString()}`;

  return (
    <section aria-labelledby="cycle-heading" className="rounded-sb-card border border-sb-line bg-sb-surface p-5 shadow-sb-card sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        {badge && <p className="text-[13px] font-semibold text-sb-brand-700 dark:text-sb-brand-400">{badge}</p>}
        {countdown && <p className="text-[13px] text-sb-ink-2">{countdown}</p>}
      </div>
      <h2 id="cycle-heading" className="mt-2 text-[20px] leading-snug font-semibold text-sb-ink sm:text-[22px]">
        Cycle <span className="tabular">{currentCycle}</span> of <span className="tabular">{totalCycles}</span>
      </h2>
      <SegmentMeter className="mt-4" filled={currentCycle} total={totalCycles} label={`Cycle ${currentCycle} of ${totalCycles}`} />

      <dl className="mt-6 space-y-3 border-t border-sb-line pt-5">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-[14px] text-sb-ink-2">This cycle’s pot</dt>
          <dd className="text-[22px] leading-8 font-semibold whitespace-nowrap text-sb-brand-700 tabular sm:text-[26px] dark:text-sb-brand-400">{pot}</dd>
        </div>
        {contributionAmount !== null && (
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-[14px] text-sb-ink-2">Your contribution</dt>
            <dd className="text-[16px] font-semibold whitespace-nowrap text-sb-ink tabular">{formatGHS(contributionAmount)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
