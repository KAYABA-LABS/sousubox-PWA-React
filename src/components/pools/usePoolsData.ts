"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/session";
import { toast } from "sonner";
import { usePoolService } from "@/services/poolService";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { ActivePoolListItem, AvailablePoolDetails, DiscoverPool, JoinedPoolListItem } from "@/lib/api";
import { useDebtStatus } from "@/hooks/use-debt-status";
import { resolveGroupPoolError, type ResolvedGroupPoolError } from "@/lib/groupPoolErrors";
import { track } from "@/lib/analytics";

export interface PoolDetailState {
  listItem: DiscoverPool;
  details: AvailablePoolDetails | null;
  isLoading: boolean;
  error: string | null;
}

/** Loads the three pool lists and owns the discover → details → join flow. */
export function usePoolsData() {
  const { userId, isLoaded } = useAuth();
  const { dbUserId } = useCurrentUser();
  const poolService = usePoolService();
  const ready = isLoaded && !!userId;

  const [active, setActive] = useState<ActivePoolListItem[] | null>(null);
  const [joined, setJoined] = useState<JoinedPoolListItem[] | null>(null);
  const [discover, setDiscover] = useState<DiscoverPool[] | null>(null);
  const [detail, setDetail] = useState<PoolDetailState | null>(null);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  // A join error that needs its own sheet (KYC, funds, tier limit…) instead of a toast.
  const [joinGate, setJoinGate] = useState<ResolvedGroupPoolError | null>(null);
  const debt = useDebtStatus(dbUserId, ready && !!dbUserId);
  // Failed loads are tracked separately so they never look like an empty list.
  const [mineFailed, setMineFailed] = useState(false);
  const [discoverFailed, setDiscoverFailed] = useState(false);

  /** Fetch the user's pools (active and waiting to start). */
  const loadMine = useCallback(async () => {
    const [a, j] = await Promise.all([
      poolService.getActivePools(dbUserId).then((v) => ({ ok: true, v })).catch(() => ({ ok: false, v: [] })),
      poolService.getJoinedPools(dbUserId).then((v) => ({ ok: true, v })).catch(() => ({ ok: false, v: [] })),
    ]);
    setMineFailed(!a.ok || !j.ok);
    setActive(a.v ?? []);
    setJoined(j.v ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbUserId]);

  /** Fetch pools that are open to join. */
  const loadDiscover = useCallback(async () => {
    try {
      setDiscover((await poolService.getDiscoverPools(dbUserId)) ?? []);
      setDiscoverFailed(false);
    } catch {
      setDiscover([]);
      setDiscoverFailed(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbUserId]);

  /** Reloads both lists, used by the retry buttons. */
  const reload = useCallback(() => {
    void loadMine();
    void loadDiscover();
  }, [loadMine, loadDiscover]);

  useEffect(() => {
    if (!ready) return;
    loadMine();
    loadDiscover();
  }, [ready, loadMine, loadDiscover]);

  /** Open the details modal for a discoverable pool and load its terms. */
  const openDetail = useCallback(
    async (pool: DiscoverPool) => {
      setDetail({ listItem: pool, details: null, isLoading: true, error: null });
      try {
        const details = await poolService.getAvailablePoolDetails(dbUserId, pool.id);
        setDetail((prev) => (prev?.listItem.id === pool.id ? { ...prev, details, isLoading: false } : prev));
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load pool details";
        setDetail((prev) => (prev?.listItem.id === pool.id ? { ...prev, error: message, isLoading: false } : prev));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dbUserId]
  );

  /** Join a pool, then refresh both lists. Returns true on success. */
  const join = useCallback(
    async (poolId: string) => {
      setJoiningId(poolId);
      try {
        await poolService.joinPool(dbUserId, poolId);
        toast.success("Successfully joined pool");
        setDetail(null);
        await Promise.all([loadMine(), loadDiscover()]);
        return true;
      } catch (err) {
        const error = resolveGroupPoolError(err);
        if (error.sheet) {
          track("group_join_blocked", { code: error.code });
          setDetail(null);
          setJoinGate(error);
        } else {
          toast.error(error.message);
          if (error.refetch) void loadDiscover();
        }
        return false;
      } finally {
        setJoiningId(null);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dbUserId, loadMine, loadDiscover]
  );

  return {
    active,
    joined,
    discover,
    mineFailed,
    discoverFailed,
    reload,
    detail,
    joiningId,
    openDetail,
    closeDetail: () => setDetail(null),
    join,
    joinGate,
    closeJoinGate: () => setJoinGate(null),
    /** Total owed (platform and group); joining is blocked while above 0. */
    owedTotal: debt.inDebt ? debt.total : 0,
  };
}
