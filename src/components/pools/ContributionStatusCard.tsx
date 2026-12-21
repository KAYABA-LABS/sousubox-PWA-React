"use client";

import { MemberAvatar } from "./MemberAvatar";
import { SegmentMeter } from "./SegmentMeter";
import type { MemberContributionProgress, MemberCycleStatus } from "./activePoolDerivations";

interface ContributionStatusCardProps {
  members: MemberCycleStatus[];
  contributedCount: number;
  totalMembers: number;
  /**
   * Paid and total contributions per member id across the full schedule. When left out,
   * each avatar shows the days paid in this cycle instead.
   */
  progress?: Map<string, MemberContributionProgress>;
}

/** One labelled group of member avatars ("Paid", "Still to pay"), each with its paid/total count. */
function MemberGroup({
  title,
  note,
  members,
  progress,
}: {
  title: string;
  note?: string;
  members: MemberCycleStatus[];
  progress?: Map<string, MemberContributionProgress>;
}) {
  if (members.length === 0) return null;
  return (
    <div>
      <h3 className="text-[13px] text-sb-ink-2">
        {title} <span className="font-semibold text-sb-ink tabular">{members.length}</span>
        {note && <span className="text-sb-danger"> · {note}</span>}
      </h3>
      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-4">
        {members.map((member) => {
          const overall = progress?.get(member.user.id);
          const caption = overall ? `${overall.paid}/${overall.total}` : `${member.paidDays}/${member.totalDays}`;
          return (
            <li key={member.user.id}>
              <MemberAvatar user={member.user} status={member.status} size="md" caption={caption} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Who has paid this cycle: a meter of paid members, then paid and unpaid members in separate groups. */
export function ContributionStatusCard({ members, contributedCount, totalMembers, progress }: ContributionStatusCardProps) {
  const paid = members.filter((m) => m.status === "paid");
  const overdue = members.filter((m) => m.status === "overdue");
  const uncovered = members.filter((m) => m.status === "uncovered");
  const unpaid = [...overdue, ...members.filter((m) => m.status === "pending")];

  return (
    <section aria-labelledby="paid-heading" className="rounded-sb-card border border-sb-line bg-sb-surface p-5 shadow-sb-card sm:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="paid-heading" className="text-[15px] font-semibold text-sb-ink">This cycle’s contributions</h2>
        <p className="shrink-0 text-[14px] text-sb-ink-2">
          <span className="font-semibold text-sb-ink tabular">{contributedCount}</span> of <span className="tabular">{totalMembers}</span> paid
        </p>
      </div>
      <SegmentMeter className="mt-4" filled={contributedCount} total={totalMembers} label={`${contributedCount} of ${totalMembers} members paid`} />

      {members.length === 0 ? (
        <p className="mt-5 text-[14px] text-sb-ink-2">No contributions recorded for this cycle yet.</p>
      ) : (
        <div className="mt-6 space-y-6">
          <MemberGroup title="Still to pay" note={overdue.length ? `${overdue.length} overdue` : undefined} members={unpaid} progress={progress} />
          <MemberGroup title="Not yet covered" members={uncovered} progress={progress} />
          <MemberGroup title="Paid" members={paid} progress={progress} />
        </div>
      )}
      {members.length > 0 && (
        <p className="mt-5 text-[13px] text-sb-ink-2">
          {progress
            ? "Under each member: contributions paid so far, out of their full schedule."
            : "Under each member: days paid this cycle."}
        </p>
      )}
    </section>
  );
}
