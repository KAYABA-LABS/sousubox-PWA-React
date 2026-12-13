import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ds";
import { formatGHS } from "@/lib/format";

interface MyContributionStatusCardProps {
  myContribution: { amount: number; isEarly: boolean; status: string; paidThisCycle: boolean };
  currentCycle: number;
  /** The pay button, shown on the card while the contribution is pending. */
  action?: ReactNode;
}

/** The member's own share this cycle: a dark "money is due" card while pending, a quiet confirmation once paid. */
export function MyContributionStatusCard({ myContribution, currentCycle, action }: MyContributionStatusCardProps) {
  if (myContribution.paidThisCycle) {
    return (
      <section aria-labelledby="my-contribution-heading" className="flex items-start gap-3 rounded-sb-card border border-sb-tint-2 bg-sb-tint p-5 sm:p-6">
        <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-sb-brand-700 dark:text-sb-brand-400" strokeWidth={2} />
        <div className="min-w-0">
          <h2 id="my-contribution-heading" className="text-[15px] font-semibold text-sb-ink">Paid for cycle <span className="tabular">{currentCycle}</span></h2>
          <p className="mt-1 text-[14px] leading-relaxed text-sb-ink-2">
            Your <span className="tabular">{formatGHS(myContribution.amount)}</span> contribution was processed.
          </p>
        </div>
      </section>
    );
  }

  return (
    <Card tone="hero" className="p-6" aria-labelledby="my-contribution-heading" role="region">
      <h2 id="my-contribution-heading" className="text-[13px] text-white/75">Your cycle <span className="tabular">{currentCycle}</span> contribution</h2>
      <p className="mt-2 text-[32px] leading-none font-semibold tracking-[-0.02em] text-white tabular">{formatGHS(myContribution.amount)}</p>
      <p className="mt-3 text-[14px] leading-snug text-white/80">Pending until you pay it.</p>
      {action && <div className="mt-6">{action}</div>}
    </Card>
  );
}
