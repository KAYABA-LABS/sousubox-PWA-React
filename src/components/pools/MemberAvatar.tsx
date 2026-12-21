"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { memberInitials, memberName } from "@/lib/pool-format";
import type { PoolMemberRef } from "@/lib/api";
import type { ContributionRingStatus, MemberCycleStatus } from "./activePoolDerivations";

const SIZE_CLASSES = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-8 h-8 text-[11px]",
  md: "w-10 h-10 text-xs",
} as const;

// Ring colours come from the sb palette rather than stock amber and red.
const RING_CLASSES: Record<ContributionRingStatus, string> = {
  paid: "ring-2 ring-sb-brand-500 dark:ring-sb-brand-400",
  pending: "ring-2 ring-sb-amber",
  overdue: "ring-2 ring-sb-danger",
  // A defaulted member's day the group pool's guarantee couldn't cover yet.
  uncovered: "outline-2 outline-dashed outline-offset-2 outline-sb-amber",
};

interface MemberAvatarProps {
  user: PoolMemberRef;
  status?: ContributionRingStatus;
  size?: keyof typeof SIZE_CLASSES;
  muted?: boolean;
  className?: string;
  /** Short text shown under the avatar, such as contribution progress "3/7". */
  caption?: string;
}

/** Member avatar with an optional caption below it. */
export function MemberAvatar({ user, status, size = "sm", muted, className, caption }: MemberAvatarProps) {
  const name = memberName(user);
  const avatar = (
    <Avatar
      role="img"
      aria-label={name}
      className={cn(
        SIZE_CLASSES[size],
        "ring-offset-2 ring-offset-sb-surface",
        status && RING_CLASSES[status],
        muted && "opacity-50 grayscale",
        className
      )}
    >
      {user.photoUrl && <AvatarImage src={user.photoUrl} alt={name} />}
      <AvatarFallback className="bg-sb-brand-800/10 dark:bg-sb-brand-700/15 text-sb-brand-600 font-bold">
        {memberInitials(user)}
      </AvatarFallback>
    </Avatar>
  );
  if (!caption) return avatar;
  return (
    <div className="flex flex-col items-center gap-1">
      {avatar}
      <span className="text-[12px] font-medium text-sb-ink-2 tabular-nums">{caption}</span>
    </div>
  );
}

interface MemberContributionAvatarProps {
  member: MemberCycleStatus;
  size?: keyof typeof SIZE_CLASSES;
}

/** Member avatar with a "paid/total days" count underneath, for contribution cards. */
export function MemberContributionAvatar({ member, size = "sm" }: MemberContributionAvatarProps) {
  const { user, status, paidDays, totalDays } = member;
  const label = `${memberName(user)}, ${paidDays} of ${totalDays} days paid`;
  return (
    <div role="group" aria-label={label} title={label}>
      <MemberAvatar user={user} status={status} size={size} caption={`${paidDays}/${totalDays}`} />
    </div>
  );
}
