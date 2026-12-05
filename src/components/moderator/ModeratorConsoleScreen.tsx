"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/session";
import { ChevronRight, Plus, Users, Wallet } from "lucide-react";
import { Badge, Card, CardHeader, EmptyNote, LinkButton, PageHeading, ProgressBar, Skeleton } from "@/components/ds";
import { useCurrentUser } from "@/hooks/use-current-user";
import { isDevMode } from "@/lib/dev";
import { formatGHS } from "@/lib/format";
import type { ModeratedGroupPoolOverview, ModeratorEarningsOverview } from "@/lib/api";
import { groupPoolService } from "@/services/groupPoolService";
import { getModeratorApplication } from "@/services/moderatorService";

type ConsoleState =
  | { status: "loading" }
  | { status: "not-approved" }
  | { status: "ready"; pools: ModeratedGroupPoolOverview[]; earnings: ModeratorEarningsOverview }
  | { status: "error"; message: string };

/** Moderator console: earnings, the pools the user runs, and a way to create one. */
export function ModeratorConsoleScreen() {
  const { userId, isLoaded } = useAuth();
  const { dbUserId } = useCurrentUser();
  const [state, setState] = useState<ConsoleState>({ status: "loading" });

  /** Checks the application is approved, then loads pools and earnings. */
  const load = useCallback(async () => {
    try {
      const application = await getModeratorApplication(dbUserId);
      if (application.status !== "APPROVED") {
        setState({ status: "not-approved" });
        return;
      }
      const [pools, earnings] = await Promise.all([
        groupPoolService.getModeratedGroupPools(dbUserId),
        groupPoolService.getModeratorEarnings(dbUserId),
      ]);
      setState({ status: "ready", pools, earnings });
    } catch (cause) {
      // Detail goes to the console; the screen shows plain copy only.
      console.error(cause);
      setState({ status: "error", message: "We couldn't load your moderator console. Try again in a moment." });
    }
  }, [dbUserId]);

  useEffect(() => {
    if (!isLoaded || (!userId && !isDevMode())) return;
    // Loads once the signed-in user is known; the console is then shown from the fetch result.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [isLoaded, userId, load]);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeading eyebrow="Manage" title="Moderator console" subtitle="Run the group pools you moderate." />
        {state.status === "ready" && (
          <LinkButton href="/manage/group-pools/new" variant="primary" icon={Plus}>
            New pool
          </LinkButton>
        )}
      </div>

      {state.status === "loading" && (
        <Card className="flex flex-col gap-3">
          <p role="status" className="sr-only">Loading your moderator console…</p>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-24 w-full" />
        </Card>
      )}

      {state.status === "error" && (
        <Card>
          <div role="alert" className="flex flex-col items-start gap-3">
            <p className="text-[14px] text-sb-ink-2">{state.message}</p>
            <button type="button" onClick={() => void load()} className="min-h-10 rounded-full bg-sb-brand-800 px-5 text-[14px] font-semibold text-white hover:bg-sb-brand-700">
              Try again
            </button>
          </div>
        </Card>
      )}

      {state.status === "not-approved" && (
        <Card className="flex flex-col items-start gap-4">
          <CardHeader icon={Users} title="Moderator access needed" boxedIcon />
          <p className="text-[15px] text-sb-ink-2">You need an approved moderator application before you can run group pools.</p>
          <LinkButton href="/manage/moderator" variant="primary" trailingArrow>
            Check your application
          </LinkButton>
        </Card>
      )}

      {state.status === "ready" && (
        <>
          <EarningsSummary earnings={state.earnings} />
          <section className="flex flex-col gap-3" aria-label="Your pools">
            {state.pools.length === 0 ? (
              <Card>
                <EmptyNote>You have no group pools yet. Create one to invite your community.</EmptyNote>
              </Card>
            ) : (
              state.pools.map((pool) => <PoolRow key={pool.id} pool={pool} />)
            )}
          </section>
        </>
      )}
    </div>
  );
}

/** Totals across all pools: fee share, bonds locked and money owed to the moderator. */
function EarningsSummary({ earnings }: { earnings: ModeratorEarningsOverview }) {
  const tiles = [
    { label: "Fee share", value: formatGHS(earnings.totalFeeShare) },
    { label: "Bond locked", value: formatGHS(earnings.totalBondLocked) },
    { label: "Owed to you", value: formatGHS(earnings.totalOwedToMe) },
  ];
  return (
    <Card className="flex flex-col gap-4">
      <CardHeader icon={Wallet} title="Earnings" boxedIcon />
      <div className="grid gap-4 sm:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.label}>
            <p className="text-[12px] text-sb-ink-2">{tile.label}</p>
            <p className="mt-0.5 text-[20px] font-bold text-sb-ink tabular-nums">{tile.value}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** One pool in the console list, with status, membership and pending requests. */
function PoolRow({ pool }: { pool: ModeratedGroupPoolOverview }) {
  const fill = pool.maxMembers > 0 ? Math.round((pool.currentMemberCount / pool.maxMembers) * 100) : 0;
  return (
    <Link
      href={`/manage/group-pools/${pool.id}`}
      className="group flex flex-col gap-4 rounded-[24px] border border-sb-line bg-sb-surface p-5 transition-colors hover:border-sb-brand-600/40 focus-visible:outline-2 focus-visible:outline-sb-brand-500"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[16px] font-semibold text-sb-ink">{pool.name ?? "Untitled pool"}</p>
          <p className="mt-0.5 text-[13px] text-sb-ink-2">
            {formatGHS(pool.contributionAmount)} a day · cycle {pool.currentCycle} of {pool.totalCycles}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {pool.pendingRequestCount > 0 && <Badge tone="warning">{pool.pendingRequestCount} pending</Badge>}
          <Badge>{pool.status.replaceAll("_", " ").toLowerCase()}</Badge>
          <ChevronRight aria-hidden="true" className="size-5 text-sb-ink-3 transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>
      <div>
        <div className="mb-1.5 flex justify-between text-[12px] text-sb-ink-2">
          <span>Members</span>
          <span className="tabular-nums">
            {pool.currentMemberCount} of {pool.maxMembers}
          </span>
        </div>
        <ProgressBar value={fill} max={100} label={`${pool.name ?? "Pool"} members`} />
      </div>
    </Link>
  );
}
