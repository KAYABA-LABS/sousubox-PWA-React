"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatGHS } from "@/lib/format";
import { memberName } from "@/lib/pool-format";
import { MemberAvatar } from "./MemberAvatar";
import { contributionRingStatus, type CompletedCycleGroup } from "./activePoolDerivations";
import type { ActivePoolPayoutEntry } from "@/lib/api";

interface PoolActivityTabsProps {
  completedCycles: CompletedCycleGroup[];
  payouts: ActivePoolPayoutEntry[];
}

const TAB_TRIGGER_CLASS =
  "min-h-10 flex-1 rounded-full px-3 text-[14px] font-semibold text-sb-ink-2 transition-colors hover:text-sb-ink focus-visible:ring-sb-brand-500 data-[state=active]:bg-sb-surface data-[state=active]:text-sb-ink data-[state=active]:shadow-sb-card";

/** The pool's history: past cycles' contributions and the payout rotation, as two tabs. */
export function PoolActivityTabs({ completedCycles, payouts }: PoolActivityTabsProps) {
  return (
    <section aria-labelledby="history-heading" className="rounded-sb-card border border-sb-line bg-sb-surface p-5 shadow-sb-card sm:p-6">
      <h2 id="history-heading" className="text-[15px] font-semibold text-sb-ink">Pool history</h2>
      <Tabs defaultValue="payouts" className="mt-4">
        <TabsList className="h-auto w-full gap-1 rounded-full bg-sb-surface-2 p-1">
          <TabsTrigger value="payouts" className={TAB_TRIGGER_CLASS}>
            Payout order
          </TabsTrigger>
          <TabsTrigger value="contributions" className={TAB_TRIGGER_CLASS}>
            Past cycles
          </TabsTrigger>
        </TabsList>
        <TabsContent value="payouts" className="mt-4">
          <PayoutTimelineTab payouts={payouts} />
        </TabsContent>
        <TabsContent value="contributions" className="mt-4">
          <ContributionTimelineTab groups={completedCycles} />
        </TabsContent>
      </Tabs>
    </section>
  );
}

/** One collapsible row per finished cycle, with who paid and who missed. */
function ContributionTimelineTab({ groups }: { groups: CompletedCycleGroup[] }) {
  if (groups.length === 0) {
    return <p className="py-6 text-center text-[14px] text-sb-ink-2">Finished cycles will show here.</p>;
  }
  const mostRecentCycle = String(groups[groups.length - 1].cycleNumber);
  return (
    <Accordion type="single" collapsible defaultValue={mostRecentCycle}>
      {groups.map((group) => {
        const paidCount = group.entries.filter((entry) => entry.completed).length;
        const missedCount = group.entries.length - paidCount;
        return (
          <AccordionItem key={group.cycleNumber} value={String(group.cycleNumber)} className="border-b border-sb-line last:border-0">
            <AccordionTrigger className="min-h-12 py-3 hover:no-underline [&>svg]:text-sb-ink-3">
              <span className="flex w-full items-baseline justify-between gap-4 pr-3">
                <span className="text-[14px] font-semibold text-sb-ink">Cycle <span className="tabular">{group.cycleNumber}</span></span>
                <span className="text-[13px] text-sb-ink-2 tabular">
                  {paidCount} paid
                  {missedCount > 0 && <span className="text-sb-danger"> · {missedCount} missed</span>}
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="pt-1 pb-4">
              <ul className="flex flex-wrap gap-2">
                {group.entries.map((entry) => (
                  <li key={`${group.cycleNumber}-${entry.dayNumber}-${entry.user.id}`}>
                    <MemberAvatar user={entry.user} status={contributionRingStatus(entry)} size="sm" />
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}

/** The rotation as a ledger: cycle, who receives it, the amount and whether it has been paid out. */
function PayoutTimelineTab({ payouts }: { payouts: ActivePoolPayoutEntry[] }) {
  if (payouts.length === 0) {
    return <p className="py-6 text-center text-[14px] text-sb-ink-2">The payout order appears once it is set.</p>;
  }
  return (
    <ol>
      {payouts.map((entry) => {
        const name = memberName(entry.user) || "To be decided";
        return (
          <li key={entry.cycleNumber} className="grid min-h-14 grid-cols-[2rem_2rem_minmax(0,1fr)_auto] items-center gap-3 py-2">
            <span className="text-[13px] text-sb-ink-2 tabular" aria-label={`Cycle ${entry.cycleNumber}`}>{entry.cycleNumber}</span>
            <MemberAvatar user={entry.user} size="sm" muted={entry.projected} />
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-medium text-sb-ink">{name}</span>
              {entry.projected && <span className="block text-[12px] text-sb-ink-2">Projected</span>}
            </span>
            <span className="text-right">
              <span className="block text-[14px] font-semibold text-sb-ink tabular">{formatGHS(entry.amount)}</span>
              <span className={entry.completed ? "block text-[12px] font-medium text-sb-brand-700 dark:text-sb-brand-400" : "block text-[12px] text-sb-ink-2"}>
                {entry.completed ? "Paid out" : "Upcoming"}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
