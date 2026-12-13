"use client";

import type { ActivePoolDetails } from "@/lib/api";
import { Button } from "@/components/ds";
import { formatGHS } from "@/lib/format";
import { shortPoolName } from "@/lib/pool-format";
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
}

/** A running pool: what the member owes now, where the rotation stands, who has paid, and the history. */
export function ActivePoolView({ details, onBack, onContribute }: ActivePoolViewProps) {
  const currentCycleEntries = currentCycleMemberStatuses(details);
  const completedCycles = groupCompletedCycles(details);
  const payouts = payoutRows(details);
  const mine = details.myContribution;

  return (
    <main id="main-content" role="main" className="flex min-h-screen flex-col bg-sb-canvas pb-16 font-sans">
      <PoolDetailHeader
        title={shortPoolName(details.nickname)}
        badgeLabel={details.healthLabel === "ON_TRACK" ? "On track" : "At risk"}
        badgeTone={details.healthLabel === "ON_TRACK" ? "emerald" : "amber"}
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
          <PoolCycleHeroCard
            tier={details.tier}
            cyclePot={details.cyclePot}
            contributionAmount={mine?.amount ?? null}
            currentCycle={details.currentCycle}
            totalCycles={details.totalCycles}
            daysLeftInCycle={details.daysLeftInCycle}
          />
          <ContributionStatusCard
            entries={currentCycleEntries}
            contributedCount={details.contributedCount}
            totalMembers={details.totalMembers}
            progress={memberContributionProgress(details)}
          />
          <PoolActivityTabs completedCycles={completedCycles} payouts={payouts} />
        </div>
      </div>
    </main>
  );
}
