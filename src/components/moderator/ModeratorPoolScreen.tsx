"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/session";
import { ArrowLeft } from "lucide-react";
import { Card, EmptyNote, PageHeading, Skeleton } from "@/components/ds";
import { useCurrentUser } from "@/hooks/use-current-user";
import { isDevMode } from "@/lib/dev";
import type { GroupPoolSwap, ModeratedGroupPoolOverview } from "@/lib/api";
import { groupPoolService } from "@/services/groupPoolService";
import { listJoinRequests, listPoolMembers, type ModeratorJoinRequest, type PoolMemberRecord } from "@/services/moderatorService";
import { JoinRequestsPanel } from "./JoinRequestsPanel";
import { PoolOverviewPanel } from "./PoolOverviewPanel";
import { PoolSettingsPanel } from "./PoolSettingsPanel";
import { SwapsPanel } from "./SwapsPanel";

/** Everything the pool screen shows, loaded together so the panels stay in step. */
export interface ModeratorPoolData {
  pool: ModeratedGroupPoolOverview & { payoutOrderType?: string };
  requests: ModeratorJoinRequest[];
  members: PoolMemberRecord[];
  swaps: GroupPoolSwap[];
}

type LoadState =
  | { status: "loading" }
  | { status: "ready"; data: ModeratorPoolData }
  | { status: "missing" }
  | { status: "error"; message: string };

/** Moderator's view of one pool: overview, join requests, members, settings, bond and swaps. */
export function ModeratorPoolScreen({ poolId }: { poolId: string }) {
  const { userId, isLoaded } = useAuth();
  const { dbUserId } = useCurrentUser();
  const [state, setState] = useState<LoadState>({ status: "loading" });

  /** Reloads the pool, its requests and its swaps. Panels call this after each action. */
  const load = useCallback(async () => {
    try {
      const [pools, requests, members, swaps] = await Promise.all([
        groupPoolService.getModeratedGroupPools(dbUserId),
        listJoinRequests(dbUserId, poolId),
        listPoolMembers(poolId),
        groupPoolService.getGroupPoolSwaps(dbUserId, poolId),
      ]);
      const pool = pools.find((candidate) => candidate.id === poolId);
      if (!pool) {
        setState({ status: "missing" });
        return;
      }
      setState({ status: "ready", data: { pool, requests, members, swaps } });
    } catch (cause) {
      // Detail goes to the console; the screen shows plain copy only.
      console.error(cause);
      setState({ status: "error", message: "We could not load this pool. Try again in a moment." });
    }
  }, [dbUserId, poolId]);

  useEffect(() => {
    if (!isLoaded || (!userId && !isDevMode())) return;
    // Loads once the signed-in user and pool id are known; the screen is then shown from the fetch result.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [isLoaded, userId, load]);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <Link href="/manage/group-pools" className="inline-flex w-fit items-center gap-2 text-[14px] font-semibold text-sb-ink-2 hover:text-sb-ink">
        <ArrowLeft aria-hidden="true" className="size-4" /> Moderator console
      </Link>

      {state.status === "loading" && (
        <Card className="flex flex-col gap-3">
          <p role="status" className="sr-only">Loading this pool…</p>
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-28 w-full" />
        </Card>
      )}
      {state.status === "missing" && (
        <Card>
          <EmptyNote>This pool is not one you moderate, or it no longer exists.</EmptyNote>
        </Card>
      )}
      {state.status === "error" && (
        <Card>
          <EmptyNote>{state.message}</EmptyNote>
        </Card>
      )}
      {state.status === "ready" && (
        <>
          <PageHeading eyebrow="Group pool" title={state.data.pool.name ?? "Untitled pool"} />
          <PoolOverviewPanel userId={dbUserId} data={state.data} onChanged={load} />
          <JoinRequestsPanel userId={dbUserId} data={state.data} onChanged={load} />
          <PoolSettingsPanel userId={dbUserId} data={state.data} onChanged={load} />
          <SwapsPanel userId={dbUserId} data={state.data} onChanged={load} />
        </>
      )}
    </div>
  );
}
