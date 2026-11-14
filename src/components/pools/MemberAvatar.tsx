"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { memberInitials, memberName } from "@/lib/pool-format";
import type { PoolMemberRef } from "@/lib/api";
import type { ContributionRingStatus, MemberCycleStatus } from "./activePoolDerivations";

const SIZE_CLASSES = {
  xs: "w-6 h-6 text-[9px]",
  sm: "w-8 h-8 text-[10px]",
  md: "w-10 h-10 text-xs",
} as const;

const RING_CLASSES: Record<ContributionRingStatus, string> = {
  paid: "ring-2 ring-emerald-500 dark:ring-emerald-400",
  pending: "ring-2 ring-amber-500 dark:ring-amber-400",
  overdue: "ring-2 ring-red-500 dark:ring-red-400",
  uncovered: "outline-2 outline-dashed outline-offset-2 outline-amber-500 dark:outline-amber-400",
};

interface MemberAvatarProps {
  user: PoolMemberRef;
  status?: ContributionRingStatus;
  size?: keyof typeof SIZE_CLASSES;
  muted?: boolean;
  className?: string;
}

export function MemberAvatar({ user, status, size = "sm", muted, className }: MemberAvatarProps) {
  const name = memberName(user);
  return (
    <Avatar
      role="img"
      aria-label={name}
      className={cn(
        SIZE_CLASSES[size],
        "ring-offset-2 ring-offset-white dark:ring-offset-[#151A1F]",
        status && RING_CLASSES[status],
        muted && "opacity-50 grayscale",
        className
      )}
    >
      {user.photoUrl && <AvatarImage src={user.photoUrl} alt={name} />}
      <AvatarFallback className="bg-[#0D4F3C]/10 dark:bg-[#156B53]/15 text-[#0D4F3C] dark:text-[#156B53] font-bold">
        {memberInitials(user)}
      </AvatarFallback>
    </Avatar>
  );
}

interface MemberContributionAvatarProps {
  member: MemberCycleStatus;
  size?: keyof typeof SIZE_CLASSES;
}

/** Member avatar with a "paid/total days" fraction underneath, for contribution cards. */
export function MemberContributionAvatar({ member, size = "sm" }: MemberContributionAvatarProps) {
  const { user, status, paidDays, totalDays } = member;
  const complete = totalDays > 0 && paidDays >= totalDays;
  const label = `${memberName(user)}, ${paidDays} of ${totalDays} days paid`;
  return (
    <div role="group" aria-label={label} title={label} className="flex flex-col items-center gap-1.5">
      <MemberAvatar user={user} status={status} size={size} />
      <span
        aria-hidden="true"
        className={cn(
          "text-[10px] font-semibold tabular-nums leading-none",
          complete ? "text-emerald-600 dark:text-emerald-400" : "text-gray-500 dark:text-gray-400"
        )}
      >
        {paidDays}/{totalDays}
      </span>
    </div>
  );
}
