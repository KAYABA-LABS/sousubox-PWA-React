"use client";

import React, { Suspense, useState, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useAuth, useUser } from "@/lib/session";
import { usePoolService } from "@/services/poolService";
import { api, ApiError } from "@/lib/api";
import { supportNewTicketHref } from "@/lib/support";
import type { ActivePoolDetails, JoinedPoolDetails } from "@/lib/api";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ActivePoolView } from "@/components/pools/ActivePoolView";
import { PoolDetailHeader } from "@/components/pools/PoolDetailHeader";
import { LinkButton } from "@/components/ds";
import { LeavePoolPanel } from "@/components/pools/LeavePoolPanel";
import { SegmentMeter } from "@/components/pools/SegmentMeter";
import { PayoutBreakdown, explainPayout } from "@/components/pools/PayoutBreakdown";
import { cn } from "@/lib/utils";
import { formatGHS, humanizeEnum } from "@/lib/format";
import { isGroupPool, perPeriod, shortPoolName } from "@/lib/pool-format";

/** "14 November 2026", or null when there is no date. */
function formatLongDate(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** Pool detail route: picks the active or joined view for the pool. */
export default function PoolDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-sb-canvas flex items-center justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-sb-brand-600" />
        </div>
      }
    >
      <PoolDetailContent />
    </Suspense>
  );
}

/** Loads the pool as active, falling back to joined when it has not started. */
function PoolDetailContent() {
  const router = useRouter();
  const params = useParams();
  const poolId = params.id as string;
  const searchParams = useSearchParams();
  const typeParam = searchParams.get("type");
  const { isLoaded } = useAuth();
  const { user } = useUser();
  const databaseUserId =
    typeof user?.unsafeMetadata?.userId === "string" ? user.unsafeMetadata.userId : null;
  const poolService = usePoolService();

  const [viewMode, setViewMode] = useState<"active" | "joined" | null>(null);
  const [activeDetails, setActiveDetails] = useState<ActivePoolDetails | null>(null);
  const [joinedDetails, setJoinedDetails] = useState<JoinedPoolDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded || !databaseUserId || !poolId) return;

    const load = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        if (typeParam === "joined") {
          setJoinedDetails(await poolService.getJoinedPoolDetails(databaseUserId || "", poolId));
          setViewMode("joined");
        } else {
          try {
            setActiveDetails(await poolService.getActivePoolDetails(databaseUserId || "", poolId));
            setViewMode("active");
          } catch (err) {
            if (typeParam === "active") throw err;
            const code = err instanceof ApiError ? err.code : undefined;
            if (code === "POOL_NOT_ACTIVE_YET" || code === "POOL_NOT_ACTIVE") {
              setJoinedDetails(await poolService.getJoinedPoolDetails(databaseUserId || "", poolId));
              setViewMode("joined");
            } else {
              throw err;
            }
          }
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : "Failed to load pool details");
        toast.error("Failed to load pool details");
      }
      setIsLoading(false);
    };

    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, databaseUserId, poolId, typeParam]);

  if (!isLoaded || isLoading) {
    return (
      <div className="min-h-screen bg-sb-canvas flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-sb-brand-600" />
      </div>
    );
  }

  if (loadError || !viewMode) {
    return (
      <main id="main-content" className="flex min-h-screen flex-col items-center justify-center bg-sb-canvas p-6 text-center">
        <h1 className="text-[20px] font-semibold text-balance text-sb-ink">We couldn’t open this pool</h1>
        <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-pretty text-sb-ink-2">
          {loadError || "It may no longer exist, or you may not have access to it."}
        </p>
        <LinkButton href="/pools" className="mt-6">
          Back to pools
        </LinkButton>
      </main>
    );
  }

  return viewMode === "active" && activeDetails ? (
    <ActivePoolView
      details={activeDetails}
      onBack={() => router.back()}
      onContribute={() => router.push(`/pools/${poolId}/contribute`)}
      onReportProblem={() => router.push(supportNewTicketHref({ category: "DISPUTE", poolId }))}
    />
  ) : joinedDetails ? (
    <JoinedView
      details={joinedDetails}
      onBack={() => router.back()}
      leave={databaseUserId ? { userId: databaseUserId, poolId, onLeft: () => router.push("/pools") } : null}
    />
  ) : null;
}

const panelClass = "rounded-sb-card border border-sb-line bg-sb-surface p-5 shadow-sb-card sm:p-6";

/** A label above a figure; the payout is the answer people open this page for, so it is set larger. */
function Figure({ label, value, unit, emphasis = false }: { label: string; value: React.ReactNode; unit?: string; emphasis?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 md:block">
      <dt className="text-[13px] text-sb-ink-2">{label}</dt>
      <dd className={cn("font-semibold tabular text-sb-ink md:mt-1", emphasis ? "text-[22px] leading-8 text-sb-brand-700 md:text-[24px] dark:text-sb-brand-400" : "text-[18px] leading-8 md:text-[20px]")}>{value}{unit && <span className="ml-1.5 text-[13px] font-normal text-sb-ink-2">{unit}</span>}</dd>
    </div>
  );
}

/** A segmented circle represents the total number of cycles, not progress through them. */
function CycleCount({ total }: { total: number }) {
  const segments = Math.max(1, Math.min(Math.round(total), 60));
  const circumference = 2 * Math.PI * 42;
  const segmentLength = circumference / segments;

  return (
    <div className="flex items-center gap-4 border-t border-sb-line pt-5 md:flex-col md:items-start md:gap-3 md:pt-6">
      <div className="relative flex size-24 shrink-0 items-center justify-center" aria-hidden="true">
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90">
          <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="5" strokeDasharray={`${segmentLength * 0.68} ${segmentLength * 0.32}`} className="text-sb-brand-600" />
        </svg>
        <span className="text-center text-[25px] leading-none font-semibold text-sb-ink tabular">{total}</span>
      </div>
      <div>
        <dt className="text-[14px] font-semibold text-sb-ink">Total cycles</dt>
        <dd className="mt-1 text-[13px] leading-snug text-sb-ink-2">{total} {total === 1 ? "cycle" : "cycles"} in this pool</dd>
      </div>
    </div>
  );
}

/** One label and value line in the membership list. */
function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-[14px] text-sb-ink-2">{label}</dt>
      <dd className="text-right text-[14px] font-semibold text-sb-ink tabular">{value}</dd>
    </div>
  );
}

/** Joined pool that has not started: the description beside the figures, seats filling, and membership with the leave action. */
function JoinedView({
  details,
  onBack,
  leave,
}: {
  details: JoinedPoolDetails;
  onBack: () => void;
  leave: { userId: string; poolId: string; onLeft: () => void } | null;
}) {
  const startLabel = formatLongDate(details.startDate);
  const max = details.template.maxMembers;
  const seatsLabel = `${details.currentMemberCount} of ${max} seats filled`;
  const explained = !!explainPayout({ intervalDays: details.payoutIntervalDays, members: max, contribution: details.contributionAmount, payout: details.payoutAmount });

  return (
    <main id="main-content" role="main" className="flex min-h-screen flex-col bg-sb-canvas pb-16 font-sans">
      <PoolDetailHeader title={shortPoolName(details.template.name)} badgeLabel="Forming" badgeTone="amber" onBack={onBack} wide />

      <div className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-5 lg:space-y-6">
        <section aria-label="Pool overview" className="overflow-hidden rounded-sb-card border border-sb-line bg-sb-surface shadow-sb-card md:grid md:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="p-5 sm:p-6 lg:p-8">
            <PayoutBreakdown
              tier={details.template.tier}
              description={details.template.description}
              intervalDays={details.payoutIntervalDays}
              members={max}
              contribution={details.contributionAmount}
              payout={details.payoutAmount}
            />
          </div>
          <dl className="grid content-start gap-4 border-t border-sb-line bg-sb-surface-2 p-5 sm:p-6 md:gap-6 md:border-t-0 md:border-l lg:p-8">
            {explained ? (
              <Figure label="You contribute" value={formatGHS(details.contributionAmount)} unit={perPeriod(details.frequency)} emphasis />
            ) : (
              <>
                <Figure label="Payout" value={formatGHS(details.payoutAmount)} emphasis />
                <Figure label="Contribution" value={formatGHS(details.contributionAmount)} />
              </>
            )}
            <CycleCount total={details.totalCycles} />
          </dl>
        </section>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-6">
          <section aria-labelledby="seats-heading" className={panelClass}>
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="seats-heading" className="text-[15px] font-semibold text-sb-ink">
                Pool members
              </h2>
              <p className="text-[14px] text-sb-ink-2">
                <span className="font-semibold text-sb-ink tabular">{details.spotsRemaining}</span> {details.spotsRemaining === 1 ? "seat" : "seats"} left
              </p>
            </div>
            <SegmentMeter className="mt-4" filled={details.currentMemberCount} total={max} label={seatsLabel} />
            <p className="mt-3 text-[14px] text-sb-ink-2">
              <span className="font-semibold text-sb-ink tabular">{details.currentMemberCount}</span> of <span className="tabular">{max}</span> members have joined
            </p>
            <div className="mt-6">
              <p className="text-[15px] font-medium text-sb-ink">{startLabel ? `Starts on ${startLabel}` : "Starts once the pool fills"}</p>
              <p className="mt-1 text-[14px] text-sb-ink-2">We’ll tell you when it starts and your first contribution is due.</p>
            </div>
          </section>

          <section aria-labelledby="membership-heading" className={panelClass}>
            <h2 id="membership-heading" className="text-[15px] font-semibold text-sb-ink">
              Your membership
            </h2>
            <dl className="mt-2">
              <Row label="Joined" value={formatLongDate(details.joinedAt) || "—"} />
              <Row label="Status" value={humanizeEnum(details.memberStatus)} />
              <Row label="Entry fee" value={formatGHS(details.template.joiningFee)} />
            </dl>
          </section>
        </div>

        {leave && <LeavePoolPanel userId={leave.userId} poolId={leave.poolId} onLeft={leave.onLeft} />}
      </div>
    </main>
  );
}
