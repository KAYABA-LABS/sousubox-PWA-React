"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/session";
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  LinkButton,
  Skeleton,
} from "@/components/ds";
import { useCurrentUser } from "@/hooks/use-current-user";
import {
  api,
  ApiError,
  type GroupPoolJoinRequest,
  type GroupPoolJoinRequestStatus,
  type GroupPoolDebt,
} from "@/lib/api";
import { redemptionBreakdown } from "@/lib/debt";
import { debtCopy } from "@/lib/copy/debt";
import { depositHref } from "@/lib/safeRedirect";
import { formatGHS, humanizeEnum } from "@/lib/format";
import { groupPoolService } from "@/services/groupPoolService";
import { GroupPoolActivity } from "./GroupPoolActivity";

const REQUEST_STATUS: Record<
  GroupPoolJoinRequestStatus,
  { label: string; tone: "success" | "warning" | "neutral" | "danger" }
> = {
  PENDING: { label: "Pending review", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  AWAITING_FUNDS: { label: "Waiting for funds", tone: "warning" },
  JOINED: { label: "Joined", tone: "success" },
  REJECTED: { label: "Declined", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  EXPIRED: { label: "Expired", tone: "neutral" },
};

function requestError(error: unknown) {
  if (!(error instanceof ApiError))
    return error instanceof Error ? error.message : "Please try again.";
  if (error.code === "INSUFFICIENT_FUNDS")
    return "Add funds to your checking account, then complete joining.";
  if (error.code === "REQUEST_NOT_OPEN")
    return "This request is no longer open. Refresh to see its latest status.";
  return error.message;
}

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}

export function GroupPoolMemberWorkspace({
  refreshKey,
  onRequestChanged,
}: {
  refreshKey: number;
  onRequestChanged: () => void;
}) {
  const { userId, isLoaded: authLoaded } = useAuth();
  const { dbUserId, isLoaded: userLoaded } = useCurrentUser();
  const [requests, setRequests] = useState<GroupPoolJoinRequest[] | null>(null);
  const [debts, setDebts] = useState<GroupPoolDebt[] | null>(null);
  const [requestErrorMessage, setRequestErrorMessage] = useState<string | null>(
    null,
  );
  const [debtErrorMessage, setDebtErrorMessage] = useState<string | null>(null);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [loadingDebts, setLoadingDebts] = useState(false);
  const [requestAction, setRequestAction] = useState<string | null>(null);
  const [debtAction, setDebtAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [openActivityPoolId, setOpenActivityPoolId] = useState<string | null>(
    null,
  );
  // Platform debt (owed to SousuBoxx after it covered missed days) and the balance that can repay it.
  const [platformOwed, setPlatformOwed] = useState<number | null>(null);
  const [availableBalance, setAvailableBalance] = useState<number | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  /** Deposit link shown after a repayment failed for lack of funds; returns here afterwards. */
  const [topUpHref, setTopUpHref] = useState<string | null>(null);
  const owedCardRef = useRef<HTMLDivElement>(null);
  const scrolledToOwed = useRef(false);
  const hasAccountIdentity =
    authLoaded && userLoaded && Boolean(userId && dbUserId);
  const effectiveUserId = dbUserId || "";

  const loadRequests = useCallback(async () => {
    if (!hasAccountIdentity) return;
    setLoadingRequests(true);
    setRequestErrorMessage(null);
    try {
      setRequests(
        await groupPoolService.getMyGroupPoolJoinRequests(effectiveUserId),
      );
    } catch (error) {
      setRequestErrorMessage(requestError(error));
    } finally {
      setLoadingRequests(false);
    }
  }, [effectiveUserId, hasAccountIdentity]);

  const loadDebts = useCallback(async () => {
    if (!hasAccountIdentity) return;
    setLoadingDebts(true);
    setDebtErrorMessage(null);
    try {
      const [groupDebts, account] = await Promise.all([
        groupPoolService.getMyGroupPoolDebts(effectiveUserId),
        api.getUserCheckingAccount(effectiveUserId).catch(() => null),
      ]);
      setDebts(groupDebts.debts);
      if (account?.success && account.checkingAccount) {
        setPlatformOwed(Number(account.checkingAccount.amountOwedBalance ?? 0));
        setAvailableBalance(account.checkingAccount.availableBalance);
      } else {
        setPlatformOwed((previous) => previous ?? 0);
      }
    } catch (error) {
      setDebtErrorMessage(requestError(error));
    } finally {
      setLoadingDebts(false);
    }
  }, [effectiveUserId, hasAccountIdentity]);

  useEffect(() => {
    if (!authLoaded || !userLoaded) return;
    if (!hasAccountIdentity) return;
    void loadRequests();
    void loadDebts();
  }, [
    authLoaded,
    userLoaded,
    hasAccountIdentity,
    loadRequests,
    loadDebts,
    refreshKey,
  ]);

  // Links such as "See what I owe" point at #what-i-owe; scroll there once the card has loaded.
  useEffect(() => {
    if (
      scrolledToOwed.current ||
      debts === null ||
      window.location.hash !== "#what-i-owe"
    )
      return;
    scrolledToOwed.current = true;
    owedCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [debts]);

  const handleCancel = async (request: GroupPoolJoinRequest) => {
    if (
      !window.confirm(
        "Cancel this group-pool join request? You can submit a new request later if the pool is still accepting members.",
      )
    )
      return;
    setRequestAction(request.id);
    setActionError(null);
    setActionMessage(null);
    try {
      await groupPoolService.cancelGroupPoolJoinRequest(
        effectiveUserId,
        request.id,
      );
      setActionMessage("Join request cancelled.");
      await loadRequests();
      onRequestChanged();
    } catch (error) {
      setActionError(requestError(error));
    } finally {
      setRequestAction(null);
    }
  };

  const handleCompleteJoin = async (request: GroupPoolJoinRequest) => {
    const amount = request.pool?.joinAmount;
    if (
      !window.confirm(
        `Complete joining${amount === undefined ? "" : ` and pay ${formatGHS(amount)} from your available checking balance`}?`,
      )
    )
      return;
    setRequestAction(request.id);
    setActionError(null);
    setActionMessage(null);
    try {
      const result = await groupPoolService.completeGroupPoolJoin(
        effectiveUserId,
        request.id,
      );
      if (result.status !== "JOINED")
        throw new Error(
          "The pool did not confirm your membership. Refresh and check your request status.",
        );
      setActionMessage("You joined the group pool.");
      await loadRequests();
    } catch (error) {
      setActionError(requestError(error));
    } finally {
      setRequestAction(null);
    }
  };
  const handleRepay = async (
    poolId: string,
    poolName: string,
    outstanding: number,
  ) => {
    if (
      !window.confirm(
        `Repay group-pool debt for ${poolName}? This uses your available checking balance, up to ${formatGHS(outstanding)}.`,
      )
    )
      return;
    setDebtAction(poolId);
    setActionError(null);
    setActionMessage(null);
    try {
      const result = await groupPoolService.repayMyGroupPoolDebt(
        effectiveUserId,
        poolId,
      );
      setActionMessage(
        `Repaid ${formatGHS(result.repaid)}. Remaining group-pool debt: ${formatGHS(result.remainingOutstanding)}.`,
      );
      setTopUpHref(null);
      await loadDebts();
    } catch (error) {
      if (error instanceof ApiError && error.code === "INSUFFICIENT_FUNDS") {
        setActionError(
          `Your available balance doesn't cover this repayment. Add funds, then repay.`,
        );
        setTopUpHref(
          depositHref(
            outstanding - (availableBalance ?? 0) > 0
              ? outstanding - (availableBalance ?? 0)
              : outstanding,
            "/pools#what-i-owe",
          ),
        );
      } else {
        setActionError(requestError(error));
      }
    } finally {
      setDebtAction(null);
    }
  };

  /** Repays all platform debt at the amount owed plus the 12.5% redemption premium. */
  const handleRedeem = async (total: number) => {
    if (
      !window.confirm(
        `Repay ${formatGHS(total)} owed to SousuBoxx from your available balance?`,
      )
    )
      return;
    setRedeeming(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const result = await api.redeemDebt(effectiveUserId);
      if (!result.success)
        throw new ApiError(
          result.message || "We couldn't repay your debt.",
          result.error,
          { data: result.data },
        );
      setActionMessage(debtCopy.redeemed);
      setTopUpHref(null);
      await loadDebts();
    } catch (error) {
      if (error instanceof ApiError && error.code === "INSUFFICIENT_FUNDS") {
        const data = (error.data ?? {}) as { redemptionAmountDue?: unknown };
        const due =
          typeof data.redemptionAmountDue === "number"
            ? data.redemptionAmountDue
            : total;
        const shortfall =
          availableBalance !== null ? Math.max(0, due - availableBalance) : due;
        setActionError(
          `You need ${formatGHS(shortfall || due)} more in your balance to clear this debt.`,
        );
        setTopUpHref(depositHref(shortfall || due, "/pools#what-i-owe"));
      } else {
        setActionError(requestError(error));
      }
    } finally {
      setRedeeming(false);
    }
  };

  const platform = redemptionBreakdown(platformOwed ?? 0);
  const debtGroups =
    debts?.reduce<
      Array<{
        poolId: string;
        poolName: string;
        status: string;
        outstanding: number;
      }>
    >((groups, debt) => {
      const existing = groups.find((group) => group.poolId === debt.poolId);
      if (existing) existing.outstanding += debt.outstanding;
      else
        groups.push({
          poolId: debt.poolId,
          poolName: debt.pool.name || "Group pool",
          status: debt.pool.status,
          outstanding: debt.outstanding,
        });
      return groups;
    }, []) ?? [];

  return (
    <section
      className="flex flex-col gap-4"
      aria-labelledby="group-pool-membership-title"
    >
      <div>
        <h2
          id="group-pool-membership-title"
          className="text-[20px] font-semibold text-sb-ink"
        >
          Group pool activity
        </h2>
        <p className="mt-1 text-[14px] text-sb-ink-2">
          Track join requests, complete approved memberships, and manage your
          group-pool debt.
        </p>
      </div>

      {!authLoaded || !userLoaded ? (
        <Card>
          <p className="text-[14px] text-sb-ink-2" role="status">
            Checking your account…
          </p>
        </Card>
      ) : !hasAccountIdentity ? (
        <Card>
          <p className="text-[14px] text-sb-ink-2" role="status">
            Sign in and link your account to view group-pool activity.
          </p>
        </Card>
      ) : (
        <>
          {(actionError || actionMessage) && (
            <div
              aria-live="polite"
              className={
                actionError
                  ? "rounded-xl border border-sb-danger/20 bg-sb-danger-tint p-3 text-[14px] text-sb-danger"
                  : "rounded-xl border border-sb-brand-600/15 bg-sb-tint p-3 text-[14px] text-sb-brand-700"
              }
            >
              {actionError || actionMessage}
              {actionError && topUpHref && (
                <div className="mt-3">
                  <LinkButton href={topUpHref} variant="primary" size="md">
                    Add funds
                  </LinkButton>
                </div>
              )}
            </div>
          )}

          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-[17px] font-semibold text-sb-ink">
                  My join requests
                </h3>
                <p className="mt-1 text-[13px] text-sb-ink-2">
                  Approvals charge the displayed joining amount only when you
                  are seated.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadRequests()}
                disabled={loadingRequests}
              >
                {loadingRequests ? "Refreshing…" : "Refresh"}
              </Button>
            </div>
            {loadingRequests && requests === null ? (
              <div
                className="mt-4 space-y-3"
                aria-busy="true"
                aria-label="Loading join requests"
              >
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            ) : requestErrorMessage ? (
              <div className="mt-4" role="alert">
                <p className="text-[14px] text-sb-danger">
                  {requestErrorMessage}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => void loadRequests()}
                >
                  Try again
                </Button>
              </div>
            ) : requests?.length ? (
              <ul className="mt-4 divide-y divide-sb-line">
                {requests.map((request) => {
                  const status = REQUEST_STATUS[request.status];
                  const canCancel =
                    request.status === "PENDING" ||
                    request.status === "AWAITING_FUNDS";
                  return (
                    <li
                      key={request.id}
                      className="flex flex-col gap-3 py-4 first:pt-1 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="truncate text-[15px] font-semibold text-sb-ink">
                            {request.pool?.name || "Group pool"}
                          </h4>
                          <Badge tone={status.tone}>{status.label}</Badge>
                        </div>
                        <p className="mt-1 text-[13px] text-sb-ink-2">
                          Requested {dateLabel(request.createdAt)}
                          {request.pool
                            ? ` · ${formatGHS(request.pool.contributionAmount)} daily · ${formatGHS(request.pool.joinAmount)} to join`
                            : ""}
                        </p>
                        {request.decisionReason && (
                          <p className="mt-1 text-[13px] text-sb-ink-2">
                            Decision: {request.decisionReason}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {request.status === "AWAITING_FUNDS" && (
                          <Button
                            size="sm"
                            onClick={() => void handleCompleteJoin(request)}
                            disabled={requestAction !== null}
                          >
                            {requestAction === request.id
                              ? "Completing…"
                              : "Complete joining"}
                          </Button>
                        )}
                        {canCancel && (
                          <Button
                            variant="dangerOutline"
                            size="sm"
                            onClick={() => void handleCancel(request)}
                            disabled={requestAction !== null}
                          >
                            {requestAction === request.id
                              ? "Cancelling…"
                              : "Cancel request"}
                          </Button>
                        )}
                        {request.status === "JOINED" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setOpenActivityPoolId((current) =>
                                current === request.poolId
                                  ? null
                                  : request.poolId,
                              )
                            }
                          >
                            {openActivityPoolId === request.poolId
                              ? "Hide pool activity"
                              : "Transparency & swaps"}
                          </Button>
                        )}
                      </div>
                      {request.status === "JOINED" &&
                        openActivityPoolId === request.poolId && (
                          <div className="basis-full">
                            <GroupPoolActivity
                              userId={effectiveUserId}
                              poolId={request.poolId}
                            />
                          </div>
                        )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyNote>
                No group-pool join requests yet. Use an invite code above to
                review and request membership.
              </EmptyNote>
            )}
          </Card>

          <Card>
            <div
              id="what-i-owe"
              ref={owedCardRef}
              className="flex scroll-mt-24 flex-wrap items-start justify-between gap-3"
            >
              <div>
                <h3 className="text-[17px] font-semibold text-sb-ink">
                  {debtCopy.pageTitle}
                </h3>
                <p className="mt-1 text-[13px] text-sb-ink-2">
                  Repay from your available balance.
                  {availableBalance !== null
                    ? ` Available now: ${formatGHS(availableBalance)}.`
                    : ""}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadDebts()}
                disabled={loadingDebts}
              >
                {loadingDebts ? "Refreshing…" : "Refresh"}
              </Button>
            </div>
            {loadingDebts && debts === null ? (
              <div
                className="mt-4 space-y-3"
                aria-busy="true"
                aria-label="Loading group-pool debt"
              >
                <Skeleton className="h-16" />
              </div>
            ) : debtErrorMessage ? (
              <div className="mt-4" role="alert">
                <p className="text-[14px] text-sb-danger">{debtErrorMessage}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => void loadDebts()}
                >
                  Try again
                </Button>
              </div>
            ) : platform.owed > 0 || debtGroups.length ? (
              <>
                {platform.owed > 0 && (
                  <div
                    data-testid="platform-debt"
                    className="mt-4 rounded-2xl bg-sb-surface-2 p-4"
                  >
                    <h4 className="text-[15px] font-semibold text-sb-ink">
                      {debtCopy.platformTitle}
                    </h4>
                    <p className="mt-1 text-[13px] leading-relaxed text-sb-ink-2">
                      {debtCopy.platformExplainer}
                    </p>
                    <dl className="mt-3 flex flex-col gap-1.5 text-[13px]">
                      <div className="flex justify-between gap-3">
                        <dt className="text-sb-ink-2">
                          {debtCopy.breakdown.owed}
                        </dt>
                        <dd className="font-semibold text-sb-ink">
                          {formatGHS(platform.owed)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-sb-ink-2">
                          {debtCopy.breakdown.premium}
                        </dt>
                        <dd className="font-semibold text-sb-ink">
                          {formatGHS(platform.premium)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3 border-t border-sb-line pt-1.5">
                        <dt className="font-semibold text-sb-ink">
                          {debtCopy.breakdown.total}
                        </dt>
                        <dd className="font-semibold text-sb-ink">
                          {formatGHS(platform.total)}
                        </dd>
                      </div>
                    </dl>
                    <Button
                      size="md"
                      className="mt-4 w-full sm:w-auto"
                      onClick={() => void handleRedeem(platform.total)}
                      disabled={redeeming || debtAction !== null}
                    >
                      {redeeming
                        ? "Repaying…"
                        : debtCopy.redeem(platform.total)}
                    </Button>
                  </div>
                )}
                {debtGroups.length > 0 && (
                  <>
                    <h4 className="mt-5 text-[15px] font-semibold text-sb-ink">
                      {debtCopy.groupTitle}
                    </h4>
                    <p className="mt-1 text-[13px] text-sb-ink-2">
                      {debtCopy.groupExplainer}
                    </p>
                    <ul className="mt-2 divide-y divide-sb-line">
                      {debtGroups.map((group) => (
                        <li
                          key={group.poolId}
                          className="flex flex-col gap-3 py-4 first:pt-1 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <h4 className="text-[15px] font-semibold text-sb-ink">
                              {group.poolName}
                            </h4>
                            <p className="mt-1 text-[13px] text-sb-ink-2">
                              {humanizeEnum(group.status)} · outstanding{" "}
                              {formatGHS(group.outstanding)}
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              void handleRepay(
                                group.poolId,
                                group.poolName,
                                group.outstanding,
                              )
                            }
                            disabled={debtAction !== null || redeeming}
                          >
                            {debtAction === group.poolId
                              ? "Repaying…"
                              : `Repay ${formatGHS(group.outstanding)}`}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <details className="mt-5 border-t border-sb-line pt-4 text-[13px] text-sb-ink-2">
                  <summary className="cursor-pointer font-semibold text-sb-ink">
                    {debtCopy.howItWorks}
                  </summary>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed">
                    {debtCopy.rules.map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ul>
                </details>
              </>
            ) : (
              <EmptyNote>{debtCopy.allClear}.</EmptyNote>
            )}
          </Card>
        </>
      )}
    </section>
  );
}
