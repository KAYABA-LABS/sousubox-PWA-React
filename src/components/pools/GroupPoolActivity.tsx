"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge, Button, Card, EmptyNote, Skeleton } from "@/components/ds";
import type { GroupPoolStatus, GroupPoolSwap, GroupPoolTransparency } from "@/lib/api";
import { ApiError } from "@/lib/api";
import { formatGHS, humanizeEnum } from "@/lib/format";
import { groupPoolService } from "@/services/groupPoolService";

function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : error instanceof Error ? error.message : "Please try again.";
}

function formatDate(value: string | null) {
  if (!value) return "To be confirmed";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "To be confirmed" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function GroupPoolActivity({ userId, poolId }: { userId: string; poolId: string }) {
  const [transparency, setTransparency] = useState<GroupPoolTransparency | null>(null);
  const [swaps, setSwaps] = useState<GroupPoolSwap[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionSwapId, setActionSwapId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [relockOpen, setRelockOpen] = useState(false);
  const [relockAmount, setRelockAmount] = useState("");
  const [relockBusy, setRelockBusy] = useState(false);

  const loadActivity = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [nextTransparency, nextSwaps] = await Promise.all([
        groupPoolService.getGroupPoolTransparency(userId, poolId),
        groupPoolService.getGroupPoolSwaps(userId, poolId),
      ]);
      setTransparency(nextTransparency);
      setSwaps(nextSwaps);
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [poolId, userId]);

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  const respond = async (swap: GroupPoolSwap, accept: boolean) => {
    if (!window.confirm(`${accept ? "Accept" : "Decline"} the payout swap for cycles ${swap.cycleA} and ${swap.cycleB}?${accept ? " The swap takes effect only after both affected members accept." : " Declining will end this swap request."}`)) return;
    setActionSwapId(swap.id);
    setActionError(null);
    setActionMessage(null);
    try {
      const result = accept
        ? await groupPoolService.acceptGroupPoolSwap(userId, swap.id)
        : await groupPoolService.declineGroupPoolSwap(userId, swap.id);
      setActionMessage(accept
        ? result.status === "ACCEPTED" ? "Both members accepted; the payout slots were swapped." : "You accepted. The other member still needs to accept."
        : "Swap declined.");
      await loadActivity();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setActionSwapId(null);
    }
  };

  const relockReserve = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = Number(relockAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setActionError("Enter a reserve amount greater than zero.");
      return;
    }
    if (!window.confirm(`Lock ${formatGHS(amount)} from your available checking balance into this group-pool reserve?`)) return;
    setRelockBusy(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const result = await groupPoolService.relockGroupPoolReserve(userId, poolId, amount);
      setActionMessage(`Reserve updated to ${formatGHS(result.securityReserve)}. ${result.lifelinesRestored} lifeline(s) restored.`);
      setRelockAmount("");
      setRelockOpen(false);
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setRelockBusy(false);
    }
  };

  if (isLoading && !transparency && !swaps) {
    return <Card><div className="space-y-3" aria-busy="true" aria-label="Loading group pool activity"><Skeleton className="h-16" /><Skeleton className="h-24" /></div></Card>;
  }

  if (loadError && !transparency && !swaps) {
    return <Card><div role="alert"><p className="text-[14px] text-sb-danger">{loadError}</p><Button variant="outline" size="sm" className="mt-3" onClick={() => void loadActivity()}>Try again</Button></div></Card>;
  }

  const statusTone: Record<GroupPoolStatus, "success" | "warning" | "neutral" | "danger"> = {
    FORMING: "warning", ACTIVE: "success", PAUSED: "danger", DISPUTED: "danger", COMPLETED: "neutral", CANCELLED: "neutral", ARCHIVED: "neutral",
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h4 className="text-[16px] font-semibold text-sb-ink">Pool transparency</h4>
            <p className="mt-1 text-[13px] text-sb-ink-2">Member-visible debt, reserve coverage, pause information, and payout timeline.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void loadActivity()} disabled={isLoading}>{isLoading ? "Refreshing…" : "Refresh"}</Button>
        </div>
        {loadError && <p role="alert" className="mt-3 text-[13px] text-sb-danger">{loadError}</p>}
        {transparency && (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Badge tone={statusTone[transparency.status]}>{humanizeEnum(transparency.status)}</Badge>
              {transparency.bond && <span className="text-[13px] text-sb-ink-2">Bond coverage {Math.round(transparency.bond.coveragePercent)}% · {formatGHS(transparency.bond.remaining)} remaining</span>}
            </div>
            {(transparency.status === "PAUSED" || transparency.pauseReason) && (
              <div className="mt-3 rounded-xl bg-sb-amber-tint p-3 text-[13px] text-sb-ink-2">
                {transparency.status === "PAUSED" ? `Pool paused${transparency.pausedAt ? ` on ${formatDate(transparency.pausedAt)}` : ""}. ` : ""}{transparency.pauseReason || "The moderator is working to restore coverage."}
              </div>
            )}
            {transparency.uncovered.days > 0 && <p className="mt-3 text-[13px] text-sb-ink-2">Uncovered contributions: {transparency.uncovered.days} day(s), {formatGHS(transparency.uncovered.amount)}.</p>}
            <div className="mt-4 border-t border-sb-line pt-3">
              <h5 className="text-[14px] font-semibold text-sb-ink">Member debt disclosed by consent</h5>
              {transparency.debts.length ? (
                <ul className="mt-2 divide-y divide-sb-line">
                  {transparency.debts.map((debt, index) => (
                    <li key={`${debt.name}-${index}`} className="flex items-start justify-between gap-3 py-2 text-[13px]">
                      <span className="text-sb-ink">{debt.name}{debt.isMe ? " (you)" : ""}<span className="block text-sb-ink-2">{debt.daysMissed} missed day(s) · {formatGHS(debt.amountRepaid)} repaid</span></span>
                      <span className="shrink-0 font-semibold text-sb-ink">{formatGHS(debt.amountOwed)} owed</span>
                    </li>
                  ))}
                </ul>
              ) : <EmptyNote>No consented member debt to display.</EmptyNote>}
            </div>
            <div className="mt-4 border-t border-sb-line pt-3">
              <h5 className="text-[14px] font-semibold text-sb-ink">Payout timeline</h5>
              {transparency.payoutTimeline.length ? (
                <ol className="mt-2 max-h-60 divide-y divide-sb-line overflow-auto">
                  {transparency.payoutTimeline.map((payout) => (
                    <li key={payout.cycleNumber} className="flex items-center justify-between gap-3 py-2 text-[13px]">
                      <span className="text-sb-ink">Cycle {payout.cycleNumber} · {payout.recipient}{payout.isMe ? " (you)" : ""}<span className="block text-sb-ink-2">{formatDate(payout.expectedPayoutDate)}</span></span>
                      <Badge tone={payout.status === "COMPLETED" ? "success" : payout.status === "FAILED" || payout.status === "HOLD" ? "warning" : "neutral"}>{humanizeEnum(payout.status)}</Badge>
                    </li>
                  ))}
                </ol>
              ) : <EmptyNote>No payout timeline is available yet.</EmptyNote>}
            </div>
          </>
        )}
      </Card>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h4 className="text-[16px] font-semibold text-sb-ink">Payout swaps</h4>
            <p className="mt-1 text-[13px] text-sb-ink-2">A swap between two future payout slots is applied only after both affected members accept.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void loadActivity()} disabled={isLoading}>{isLoading ? "Refreshing…" : "Refresh"}</Button>
        </div>
        {loadError && !swaps && <p role="alert" className="mt-3 text-[13px] text-sb-danger">{loadError}</p>}
        {swaps?.length ? (
          <ul className="mt-3 divide-y divide-sb-line">
            {swaps.map((swap) => {
              const isParticipant = swap.userA === userId || swap.userB === userId;
              const acceptedByMe = swap.userA === userId ? Boolean(swap.acceptedAAt) : swap.userB === userId ? Boolean(swap.acceptedBAt) : false;
              const canRespond = swap.status === "PENDING" && isParticipant && !acceptedByMe && new Date(swap.expiresAt).getTime() > Date.now();
              return (
                <li key={swap.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[14px] font-semibold text-sb-ink">Cycles {swap.cycleA} and {swap.cycleB}</p>
                      <p className="mt-1 text-[12px] text-sb-ink-2">Expires {formatDate(swap.expiresAt)}{isParticipant ? acceptedByMe ? " · You accepted" : " · Your response is needed" : ""}</p>
                    </div>
                    <Badge tone={swap.status === "ACCEPTED" ? "success" : swap.status === "PENDING" ? "warning" : "neutral"}>{humanizeEnum(swap.status)}</Badge>
                  </div>
                  {canRespond && (
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" onClick={() => void respond(swap, true)} disabled={actionSwapId !== null}>{actionSwapId === swap.id ? "Saving…" : "Accept swap"}</Button>
                      <Button variant="dangerOutline" size="sm" onClick={() => void respond(swap, false)} disabled={actionSwapId !== null}>Decline</Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : swaps ? <EmptyNote>No payout swap requests for this pool.</EmptyNote> : null}
        <div className="mt-4 border-t border-sb-line pt-3">
          <h5 className="text-[14px] font-semibold text-sb-ink">Restore your reserve</h5>
          <p className="mt-1 text-[13px] text-sb-ink-2">Members reinstated after clearing a default can lock up to the remaining reserve limit to restore contribution lifelines.</p>
          {!relockOpen ? (
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setRelockOpen(true)}>Enter reserve amount</Button>
          ) : (
            <form className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={relockReserve}>
              <div className="min-w-0 flex-1">
                <label htmlFor={`group-pool-relock-${poolId}`} className="mb-1.5 block text-[13px] font-semibold text-sb-ink">Amount to lock (GHS)</label>
                <input id={`group-pool-relock-${poolId}`} type="number" inputMode="decimal" min="0.01" step="0.01" value={relockAmount} onChange={(event) => setRelockAmount(event.target.value)} required disabled={relockBusy} className="h-10 w-full rounded-xl border border-sb-line-strong bg-sb-surface px-3 text-[14px] text-sb-ink focus-visible:border-sb-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sb-brand-600/20" />
              </div>
              <Button type="submit" size="sm" disabled={!relockAmount || relockBusy}>{relockBusy ? "Locking…" : "Lock reserve"}</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setRelockOpen(false)} disabled={relockBusy}>Cancel</Button>
            </form>
          )}
        </div>
        {actionError && <p role="alert" className="mt-3 text-[13px] text-sb-danger">{actionError}</p>}
        {actionMessage && <p role="status" className="mt-3 text-[13px] text-sb-brand-700">{actionMessage}</p>}
      </Card>
    </div>
  );
}
