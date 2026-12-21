"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, XCircle } from "lucide-react";
import { Badge } from "@/components/ds";
import { PayoutBreakdown } from "@/components/pools/PayoutBreakdown";
import { SegmentMeter } from "@/components/pools/SegmentMeter";
import { formatGHS } from "@/lib/format";
import { perPeriod, poolBadge, shortPoolName } from "@/lib/pool-format";
import { DebtJoinBlock } from "@/components/pools/DebtJoinBlock";
import type { DiscoverPool, AvailablePoolDetails } from "@/lib/api";

interface PoolDetailModalProps {
  listItem: DiscoverPool;
  details: AvailablePoolDetails | null;
  isLoadingDetails: boolean;
  detailsError: string | null;
  isOpen: boolean;
  onClose: () => void;
  onJoin: (poolId: string, slots: number) => void;
  isJoining: boolean;
  /** Total the user owes; when above 0 joining is blocked with a link to the debts page. */
  owedTotal?: number;
}

/** Long date such as "20 December 2026", or null. */
function formatLongDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** One line of the join-cost slip: a label, what it is for, and its amount. */
function CostLine({ label, note, value }: { label: string; note: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt>
        <span className="block text-[14px] text-sb-ink">{label}</span>
        <span className="mt-0.5 block max-w-[22ch] text-[13px] leading-snug text-sb-ink-2">{note}</span>
      </dt>
      <dd className="shrink-0 text-[15px] font-medium whitespace-nowrap text-sb-ink tabular">{value}</dd>
    </div>
  );
}

/** Pool dialog shown from Discover: how the pool pays out, seats left and what joining costs, with the join action. */
export function PoolDetailModal({
  listItem,
  details,
  isLoadingDetails,
  detailsError,
  isOpen,
  onClose,
  onJoin,
  isJoining,
  owedTotal = 0,
}: PoolDetailModalProps) {
  const badge = poolBadge(listItem.template);
  const slots = 1;
  const ready = !!details && !detailsError;

  const members = details?.template.maxMembers ?? listItem.template?.maxMembers ?? 0;
  const joined = details?.currentMemberCount ?? listItem.currentMemberCount;
  const spotsLeft = details?.spotsRemaining ?? listItem.spotsRemaining;
  const joinTotal = details?.joinAmount ?? 0;
  const fee = details?.joiningFee ?? details?.template.joiningFee ?? 0;
  const reserve = details?.securityReserve ?? Math.max(0, joinTotal - fee);
  const startLabel = formatLongDate(details?.startDate);
  const contribution = details?.contributionAmount ?? listItem.contributionAmount;
  const frequency = details?.frequency ?? listItem.frequency;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="gap-3 px-5 pt-5 pr-14 pb-5 text-left sm:px-6 sm:pt-6 sm:pb-6">
          {badge && <Badge tone="success" className="self-start">{badge}</Badge>}
          <DialogTitle className="text-[22px] leading-tight font-semibold tracking-[-0.01em] text-balance text-sb-ink sm:text-[26px]">
            {shortPoolName(listItem.template.name)}
          </DialogTitle>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-sb-ink-2 tabular">
            <span>{formatGHS(contribution)} {perPeriod(frequency)}</span>
            <span aria-hidden="true" className="text-sb-ink-3">·</span>
            <span>{members} members</span>
          </p>
        </DialogHeader>

        {isLoadingDetails && !details && (
          <div className="flex flex-1 items-center justify-center py-16">
            <Loader2 aria-label="Loading pool details" className="size-6 animate-spin text-sb-brand-600 dark:text-sb-brand-400" />
          </div>
        )}

        {detailsError && (
          <div className="flex flex-1 flex-col items-center justify-center px-5 py-16 text-center">
            <XCircle aria-hidden="true" className="mb-3 size-10 text-sb-amber" />
            <p className="mb-4 text-[14px] text-sb-ink-2">{detailsError}</p>
            <Button variant="secondary" onClick={onClose}>Close</Button>
          </div>
        )}

        {ready && (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto md:grid md:grid-cols-[minmax(0,1fr)_19rem] md:overflow-hidden">
              <div className="space-y-8 px-5 pt-2 pb-6 sm:px-6 md:overflow-y-auto">
                <PayoutBreakdown
                  tier={listItem.template.tier}
                  showTier={false}
                  intervalDays={details.payoutIntervalDays}
                  members={members}
                  contribution={details.contributionAmount}
                  payout={details.payoutAmount}
                />
                <section aria-labelledby="modal-seats">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 id="modal-seats" className="text-[15px] font-semibold text-sb-ink">Seats</h3>
                    <p className="text-[14px] text-sb-ink-2">
                      <span className="font-semibold text-sb-ink tabular">{spotsLeft}</span> {spotsLeft === 1 ? "seat" : "seats"} left
                    </p>
                  </div>
                  <SegmentMeter className="mt-3" filled={joined} total={members} label={`${joined} of ${members} seats filled`} />
                  <p className="mt-3 text-[14px] text-sb-ink-2">
                    <span className="font-semibold text-sb-ink tabular">{joined}</span> of <span className="tabular">{members}</span> members have joined.
                    The cycle repeats until everyone has had a turn. Names stay hidden until the pool starts.
                  </p>
                </section>
              </div>

              <div className="bg-sb-surface-2 px-5 py-6 sm:px-6 md:overflow-y-auto">
                <h3 className="text-[13px] text-sb-ink-2">To join you pay</h3>
                <p className="mt-1 text-[28px] leading-9 font-semibold text-sb-ink tabular">{formatGHS(joinTotal)}</p>
                <dl className="mt-6 space-y-4">
                  <CostLine label="Security reserve" note="Covers missed contributions. Refunded if you leave before the pool starts." value={formatGHS(reserve)} />
                  <CostLine label="Entry fee" note="Non-refundable processing fee." value={formatGHS(fee)} />
                </dl>
                <p className="mt-6 text-[14px] text-sb-ink-2">
                  After the pool starts you contribute{" "}
                  <span className="font-semibold text-sb-ink tabular">{formatGHS(details.contributionAmount)}</span> {perPeriod(details.frequency)}.
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-sb-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
              <p className="text-[14px] text-sb-ink-2">
                {startLabel ? `First contribution is due on ${startLabel}.` : "First contribution is due on the group’s start day."}
              </p>
              {owedTotal > 0 ? (
                <DebtJoinBlock total={owedTotal} className="sm:max-w-sm" />
              ) : (
                <Button
                  onClick={() => onJoin(listItem.id, slots)}
                  disabled={isJoining}
                  className="h-12 rounded-full bg-sb-brand-800 px-8 font-semibold text-white hover:bg-sb-brand-700 sm:min-w-44"
                >
                  {isJoining ? <Loader2 aria-label="Joining" className="size-5 animate-spin" /> : `Join pool · ${formatGHS(joinTotal)}`}
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
