import Link from "next/link";
import { Card, LinkButton, Skeleton } from "@/components/ds";
import type { ActivePoolListItem } from "@/lib/api";
import { daysUntil, describeDue, formatGHS, formatShortDate } from "@/lib/format";
import { ModeratorToolsCard } from "@/components/moderator/ModeratorToolsCard";
import { shortPoolName } from "@/lib/pool-format";

/** Active pools still owing this cycle's contribution, soonest first. */
export function duePools(active: ActivePoolListItem[]) {
  return active
    .filter((p) => p.contributionStatus?.toUpperCase() === "PENDING")
    .sort((a, b) => (daysUntil(a.nextContributionDue) ?? 9999) - (daysUntil(b.nextContributionDue) ?? 9999));
}

/** What the rail says when nothing is due: the pools that are still waiting to start, or a nudge to join one. */
function waitingLine(upcoming: number) {
  if (upcoming === 0) return "Join a pool to start saving with others.";
  const pools = upcoming === 1 ? "1 pool starts" : `${upcoming} pools start`;
  return `${pools} once ${upcoming === 1 ? "it fills" : "they fill"}. We’ll remind you before your first contribution.`;
}

/** Rail for the Pools screen: the next contribution, anything else due, and moderator links. */
export function PoolsRail({ active, upcoming = 0 }: { active: ActivePoolListItem[] | null; upcoming?: number }) {
  if (active === null) {
    return (
      <>
        <Skeleton className="h-[184px] rounded-sb-card" />
        <ModeratorToolsCard />
      </>
    );
  }
  const due = duePools(active);
  const next = due[0];
  const others = due.slice(1, 4);

  return (
    <>
      {next ? (
        <Card tone="hero" className="p-6">
          <p className="text-[13px] text-white/75">Next contribution · due {describeDue(daysUntil(next.nextContributionDue)) ?? "soon"}</p>
          <h2 className="mt-2 text-[32px] leading-none font-semibold tracking-[-0.02em] text-white tabular">{formatGHS(next.contributionAmount)}</h2>
          <p className="mt-3 text-[14px] leading-snug text-white/80">{shortPoolName(next.template.name)}</p>
          <LinkButton href={`/pools/${next.id}/contribute`} variant="light" size="lg" className="mt-6 w-full">
            Pay now
          </LinkButton>
        </Card>
      ) : (
        <Card>
          <p className="text-[13px] text-sb-ink-2">Contributions</p>
          <h2 className="mt-1 text-[20px] leading-snug font-semibold text-sb-ink">All caught up</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-sb-ink-2">{waitingLine(upcoming)}</p>
        </Card>
      )}

      {others.length > 0 && (
        <Card>
          <h2 className="text-[15px] font-semibold text-sb-ink">Also due</h2>
          <ul className="mt-2">
            {others.map((pool) => (
              <li key={pool.id}>
                <Link
                  href={`/pools/${pool.id}/contribute`}
                  className="flex min-h-14 items-center justify-between gap-4 rounded-lg py-2 transition-colors hover:text-sb-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-500"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold text-sb-ink">{shortPoolName(pool.template.name)}</span>
                    <span className="block text-[13px] text-sb-ink-2">Due {formatShortDate(pool.nextContributionDue) ?? "soon"}</span>
                  </span>
                  <span className="shrink-0 text-[14px] font-semibold text-sb-ink tabular">{formatGHS(pool.contributionAmount)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {due.length > 4 && <p className="mt-2 text-[13px] text-sb-ink-2">Plus {due.length - 4} more in your pools.</p>}
        </Card>
      )}

      <ModeratorToolsCard />
    </>
  );
}
