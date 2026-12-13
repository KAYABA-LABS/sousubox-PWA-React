"use client";

import { MemberAvatar } from "./MemberAvatar";
import { SegmentMeter } from "./SegmentMeter";
import { contributionRingStatus, type MemberContributionProgress } from "./activePoolDerivations";
import type { ActivePoolContributionEntry } from "@/lib/api";

interface ContributionStatusCardProps {
  entries: ActivePoolContributionEntry[];
  contributedCount: number;
  totalMembers: number;
  /** Paid and total contributions per member id, shown under each avatar. */
  progress: Map<string, MemberContributionProgress>;
}

/** One labelled group of member avatars ("Paid", "Still to pay"), each with its paid/total count. */
function MemberGroup({ title, note, entries, progress }: { title: string; note?: string; entries: ActivePoolContributionEntry[]; progress: Map<string, MemberContributionProgress> }) {
  if (entries.length === 0) return null;
  return (
    <div>
      <h3 className="text-[13px] text-sb-ink-2">
        {title} <span className="font-semibold text-sb-ink tabular">{entries.length}</span>
        {note && <span className="text-sb-danger"> · {note}</span>}
      </h3>
      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-4">
        {entries.map((entry) => {
          const member = progress.get(entry.user.id);
          return (
            <li key={entry.user.id}>
              <MemberAvatar
                user={entry.user}
                status={contributionRingStatus(entry)}
                size="md"
                caption={member ? `${member.paid}/${member.total}` : undefined}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Who has paid this cycle: a meter of paid members, then paid and unpaid members in separate groups. */
export function ContributionStatusCard({ entries, contributedCount, totalMembers, progress }: ContributionStatusCardProps) {
  const paid = entries.filter((entry) => contributionRingStatus(entry) === "paid");
  const overdue = entries.filter((entry) => contributionRingStatus(entry) === "overdue");
  const unpaid = [...overdue, ...entries.filter((entry) => contributionRingStatus(entry) === "pending")];

  return (
    <section aria-labelledby="paid-heading" className="rounded-sb-card border border-sb-line bg-sb-surface p-5 shadow-sb-card sm:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="paid-heading" className="text-[15px] font-semibold text-sb-ink">This cycle’s contributions</h2>
        <p className="shrink-0 text-[14px] text-sb-ink-2">
          <span className="font-semibold text-sb-ink tabular">{contributedCount}</span> of <span className="tabular">{totalMembers}</span> paid
        </p>
      </div>
      <SegmentMeter className="mt-4" filled={contributedCount} total={totalMembers} label={`${contributedCount} of ${totalMembers} members paid`} />

      {entries.length === 0 ? (
        <p className="mt-5 text-[14px] text-sb-ink-2">No contributions recorded for this cycle yet.</p>
      ) : (
        <div className="mt-6 space-y-6">
          <MemberGroup title="Still to pay" note={overdue.length ? `${overdue.length} overdue` : undefined} entries={unpaid} progress={progress} />
          <MemberGroup title="Paid" entries={paid} progress={progress} />
        </div>
      )}
      {entries.length > 0 && <p className="mt-5 text-[13px] text-sb-ink-2">Under each member: contributions paid so far, out of their full schedule.</p>}
    </section>
  );
}
