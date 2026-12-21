"use client";

import type { ActivePoolDetails } from "@/lib/api";
import { Flag } from "lucide-react";
import { Button } from "@/components/ds";
import { PausedBanner } from "./PausedBanner";
import { groupPoolCopy } from "@/lib/copy/groupPools";
import { MovedToEndNotice } from "./MovedToEndNotice";
import { formatGHS } from "@/lib/format";
import { poolBadge, shortPoolName } from "@/lib/pool-format";
import { PoolDetailHeader } from "./PoolDetailHeader";
import { PoolCycleHeroCard } from "./PoolCycleHeroCard";
import { ContributionStatusCard } from "./ContributionStatusCard";
import { MyContributionStatusCard } from "./MyContributionStatusCard";
import { PoolActivityTabs } from "./PoolActivityTabs";
import { currentCycleMemberStatuses, groupCompletedCycles, memberContributionProgress, payoutRows } from "./activePoolDerivations";

interface ActivePoolViewProps {
  details: ActivePoolDetails;
  onBack: () => void;
  onContribute: () => void;
  onReportProblem?: () => void;
}

/** A running pool: what the member owes now, where the rotation stands, who has paid, and the history. */
export function ActivePoolView({ details, onBack, onContribute, onReportProblem }: ActivePoolViewProps) {
  // Template pools pause (never cancel) when more than 30% of members default.
  const isPaused = details.status?.toUpperCase() === "PAUSED";
  const currentCycleMembers = currentCycleMemberStatuses(details);
  const completedCycles = groupCompletedCycles(details);
  const payouts = payoutRows(details);
  const mine = details.myContribution;

  return (
    <main id="main-content" role="main" className="flex min-h-screen flex-col bg-sb-canvas pb-16 font-sans">
      <PoolDetailHeader
        title={shortPoolName(details.nickname)}
        badgeLabel={isPaused ? "Paused" : details.healthLabel === "ON_TRACK" ? "On track" : "At risk"}
        badgeTone={!isPaused && details.healthLabel === "ON_TRACK" ? "emerald" : "amber"}
        onBack={onBack}
        wide
      />

      <div className="mx-auto grid w-full max-w-5xl flex-1 content-start gap-4 px-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-6">
        {mine && (
          <div className="lg:col-start-2 lg:row-start-1">
            <div className="lg:sticky lg:top-6">
              <MyContributionStatusCard
                myContribution={mine}
                currentCycle={details.currentCycle}
                action={
                  <Button variant="light" size="lg" className="w-full" onClick={onContribute}>
                    Pay {formatGHS(mine.amount)}
                  </Button>
                }
              />
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:gap-6">
          {isPaused && <PausedBanner pauseReason={details.pauseReason ?? "DEFAULT_THRESHOLD"} />}
          {details.memberRisk?.status === "DEFAULTED" && <MovedToEndNotice />}
          <PoolCycleHeroCard
            badge={poolBadge(details)}
            cyclePot={details.cyclePot}
            contributionAmount={mine?.amount ?? null}
            currentCycle={details.currentCycle}
            totalCycles={details.totalCycles}
            daysLeftInCycle={details.daysLeftInCycle}
          />
          <ContributionStatusCard
            members={currentCycleMembers}
            contributedCount={details.contributedCount}
            totalMembers={details.totalMembers}
            progress={memberContributionProgress(details)}
          />
          <PoolActivityTabs completedCycles={completedCycles} payouts={payouts} />
          {onReportProblem && (
            <button
              type="button"
              onClick={onReportProblem}
              className="flex min-h-11 items-center justify-center gap-1.5 self-center rounded-full px-4 text-[13px] font-semibold text-sb-ink-2 transition-colors hover:text-sb-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-500"
            >
              <Flag aria-hidden="true" className="size-3.5" /> {groupPoolCopy.reportProblem}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
