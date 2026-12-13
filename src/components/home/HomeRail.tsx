import Link from "next/link";
import { TrendingUp, Zap } from "lucide-react";
import { Card, EmptyNote, HeroCard, LinkButton, ProTipCard, Skeleton } from "@/components/ds";
import { formatGHS } from "@/lib/format";
import { INVEST_ENABLED } from "@/lib/features";
import { newPlanHref } from "@/lib/plans";
import { shortPoolName } from "@/lib/pool-format";
import type { HomeData } from "./useHomeData";

/** Recent pool contributions, newest first, as ledger rows: pool and cycle on the left, amount and state on the right. */
function RecentActivity({ data }: { data: HomeData }) {
  return (
    <Card>
      <h2 className="text-[15px] font-semibold text-sb-ink">Recent activity</h2>
      <ul className="mt-2 flex flex-col">
        {data.isLoading &&
          [0, 1, 2].map((i) => (
            <li key={i} className="flex min-h-16 items-center justify-between gap-4 py-2">
              <Skeleton className="h-10 w-40" />
              <Skeleton className="h-10 w-20" />
            </li>
          ))}
        {!data.isLoading && data.recent.length === 0 && <EmptyNote>Your contributions will show up here.</EmptyNote>}
        {data.recent.map((entry) => (
          <li key={entry.id}>
            <Link
              href={`/pools/${entry.poolId}`}
              className="group flex min-h-16 items-center justify-between gap-4 rounded-xl py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-500"
            >
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-semibold text-sb-ink transition-colors group-hover:text-sb-brand-700 dark:group-hover:text-sb-brand-400">{shortPoolName(entry.poolName)}</span>
                <span className="block text-[13px] text-sb-ink-2">
                  Contribution · cycle <span className="tabular">{entry.cycleNumber}</span>
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-[14px] font-semibold text-sb-ink tabular">{formatGHS(entry.amount)}</span>
                <span className={entry.completed ? "block text-[13px] text-sb-brand-700 dark:text-sb-brand-400" : "block text-[13px] text-sb-ink-2"}>
                  {entry.completed ? "Paid" : "Pending"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Dark "money is due" card, shown only while the member owes their pools something. */
function OwedCard({ owed }: { owed: number }) {
  return (
    <Card tone="hero" className="p-6">
      <h2 className="text-[13px] text-white/75">Owed to your pools</h2>
      <p className="mt-2 text-[32px] leading-none font-semibold tracking-[-0.02em] text-white tabular">{formatGHS(owed)}</p>
      <p className="mt-3 text-[14px] leading-snug text-white/80">Add money so your next contributions can go through.</p>
      <LinkButton href="/deposit" variant="light" size="lg" className="mt-6 w-full">
        Add money
      </LinkButton>
    </Card>
  );
}

/** Right rail of the Home screen. */
export function HomeRail({ data }: { data: HomeData }) {
  const owed = Number(data.account?.amountOwedBalance ?? 0);
  return (
    <>
      {INVEST_ENABLED ? (
        <>
          <HeroCard
            icon={Zap}
            eyebrow="Quick Actions"
            title="Ready to save more?"
            corner={
              <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-white/10 text-sb-brand-300">
                <TrendingUp className="size-4" strokeWidth={1.75} />
              </span>
            }
            action={
              <LinkButton href={newPlanHref()} variant="light" size="lg" trailingArrow className="w-full">
                Create Plan
              </LinkButton>
            }
          >
            Start a new savings plan today and build a better future.
          </HeroCard>
          <ProTipCard href={`${newPlanHref("auto")}`} cta="Set it up" tall>
            Set up auto-save to grow your savings effortlessly.
          </ProTipCard>
        </>
      ) : (
        !data.isLoading && owed > 0 && <OwedCard owed={owed} />
      )}
      <RecentActivity data={data} />
    </>
  );
}
