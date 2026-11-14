import type { PoolDetailsMember, PoolDetailsResponse } from "@/lib/api";

/** Mirrors the backend's MAX_RELOCK_DAILY_MULTIPLE and safetyNetScale (GP-53, TP-05). */
export const MAX_RELOCK_MULTIPLE = 3;

const round2 = (n: number) => Math.round(n * 100) / 100;

export const safetyNetScale = (payoutIntervalDays: number) => Math.max(1, Math.ceil(payoutIntervalDays / 7));

export interface RelockPlan {
  /** Money per restored lifeline: daily × safetyNetScale. */
  unit: number;
  /** Most the member can lock now: 3 × unit − current reserve. */
  maxAmount: number;
  /** Lifelines the member can still win back. */
  lifelineRoom: number;
}

/** The signed-in member's row, if they're a member reinstated after a default (ACTIVE with `everDefaultedAt`). */
export function reinstatedMember(details: PoolDetailsResponse | null | undefined, userId: string): PoolDetailsMember | null {
  if (!userId || !Array.isArray(details?.members)) return null;
  const me = details.members.find((m) => (m.userId ?? m.user?.id) === userId);
  return me && me.status === "ACTIVE" && me.everDefaultedAt ? me : null;
}

export function relockPlan(details: PoolDetailsResponse, member: PoolDetailsMember): RelockPlan | null {
  const daily = details.contributionAmount;
  const interval = details.payoutIntervalDays;
  if (typeof daily !== "number" || !(daily > 0) || typeof interval !== "number" || !(interval > 0)) return null;
  const unit = round2(daily * safetyNetScale(interval));
  const maxAmount = Math.max(0, round2(unit * MAX_RELOCK_MULTIPLE - (member.securityReserve ?? 0)));
  const poolLifelines = typeof details.contributionLifelines === "number" ? details.contributionLifelines : MAX_RELOCK_MULTIPLE;
  const lifelineRoom = Math.max(0, Math.min(MAX_RELOCK_MULTIPLE, poolLifelines) - (member.contributionLifeline ?? 0));
  return { unit, maxAmount, lifelineRoom };
}

/** Lifelines a given amount restores: one per full unit, capped by the room left (same as the backend). */
export function lifelinesFor(amount: number, plan: RelockPlan): number {
  if (!(amount > 0) || !(plan.unit > 0)) return 0;
  return Math.min(Math.floor(round2(amount / plan.unit + 1e-9)), plan.lifelineRoom);
}
