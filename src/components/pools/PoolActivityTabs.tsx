"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatGHS } from "@/lib/format";
import { memberName } from "@/lib/pool-format";
import { debtCopy } from "@/lib/copy/debt";
import { MemberAvatar, MemberContributionAvatar } from "./MemberAvatar";
import type { CompletedCycleGroup } from "./activePoolDerivations";
import type { ActivePoolPayoutEntry, PayoutStatus } from "@/lib/api";

interface PoolActivityTabsProps {
  completedCycles: CompletedCycleGroup[];
  payouts: ActivePoolPayoutEntry[];
  /** Group pools only: HOLD/FAILED per cycle (see `payoutStatusMap`). */
  payoutStatuses?: Map<number, PayoutStatus>;
}

const TAB_TRIGGER_CLASS =
  "min-h-10 flex-1 rounded-full px-3 text-[14px] font-semibold text-sb-ink-2 transition-colors hover:text-sb-ink focus-visible:ring-sb-brand-500 data-[state=active]:bg-sb-surface data-[state=active]:text-sb-ink data-[state=active]:shadow-sb-card";

/** The pool's history: past cycles' contributions and the payout rotation, as two tabs. */
export function PoolActivityTabs({ completedCycles, payouts, payoutStatuses }: PoolActivityTabsProps) {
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
          <PayoutTimelineTab payouts={payouts} statuses={payoutStatuses} />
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
        const paidCount = group.members.filter((m) => m.status === "paid").length;
        const uncoveredCount = group.members.filter((m) => m.status === "uncovered").length;
        const missedCount = group.members.length - paidCount - uncoveredCount;
        return (
          <AccordionItem key={group.cycleNumber} value={String(group.cycleNumber)} className="border-b border-sb-line last:border-0">
            <AccordionTrigger className="min-h-12 py-3 hover:no-underline [&>svg]:text-sb-ink-3">
              <span className="flex w-full items-baseline justify-between gap-4 pr-3">
                <span className="text-[14px] font-semibold text-sb-ink">Cycle <span className="tabular">{group.cycleNumber}</span></span>
                <span className="text-[13px] text-sb-ink-2 tabular">
                  {paidCount} paid
                  {missedCount > 0 && <span className="text-sb-danger"> · {missedCount} missed</span>}
                  {uncoveredCount > 0 && <span className="text-sb-amber"> · {uncoveredCount} not yet covered</span>}
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="pt-1 pb-4">
              <ul className="flex flex-wrap gap-3">
                {group.members.map((member) => (
                  <li key={`${group.cycleNumber}-${member.user.id}`}>
                    <MemberContributionAvatar member={member} size="sm" />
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
function PayoutTimelineTab({ payouts, statuses }: { payouts: ActivePoolPayoutEntry[]; statuses?: Map<number, PayoutStatus> }) {
  if (payouts.length === 0) {
    return <p className="py-6 text-center text-[14px] text-sb-ink-2">The payout order appears once it is set.</p>;
  }
  return (
    <ol>
      {payouts.map((entry) => {
        const name = memberName(entry.user) || "To be decided";
        const status = statuses?.get(entry.cycleNumber);
        const paidOut = entry.completed || status === "COMPLETED";
        const stateLabel = paidOut ? "Paid out" : status === "HOLD" ? "Held" : status === "FAILED" ? "Not paid" : "Upcoming";
        const stateClass = paidOut
          ? "block text-[12px] font-medium text-sb-brand-700 dark:text-sb-brand-400"
          : status === "HOLD"
            ? "block text-[12px] font-medium text-sb-amber"
            : status === "FAILED"
              ? "block text-[12px] font-medium text-sb-danger"
              : "block text-[12px] text-sb-ink-2";
        return (
          <li key={entry.cycleNumber} className="grid min-h-14 grid-cols-[2rem_2rem_minmax(0,1fr)_auto] items-center gap-3 py-2">
            <span className="text-[13px] text-sb-ink-2 tabular" aria-label={`Cycle ${entry.cycleNumber}`}>{entry.cycleNumber}</span>
            <MemberAvatar user={entry.user} size="sm" muted={entry.projected} />
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-medium text-sb-ink">{name}</span>
              {status === "HOLD" ? (
                <span className="block text-[12px] text-sb-amber">Held, will be paid when the pool resumes</span>
              ) : (
                entry.projected && <span className="block text-[12px] text-sb-ink-2">Projected</span>
              )}
              {typeof entry.debtDeducted === "number" && entry.debtDeducted > 0 && (
                <span className="block text-[12px] text-sb-danger">{debtCopy.payoutDebtDeducted(entry.debtDeducted)}</span>
              )}
            </span>
            <span className="text-right">
              <span className="block text-[14px] font-semibold text-sb-ink tabular">{formatGHS(entry.amount)}</span>
              <span className={stateClass}>{stateLabel}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
