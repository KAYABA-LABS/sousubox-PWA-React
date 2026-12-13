import type { PoolMemberRef } from "@/lib/api";

export function memberName(user: PoolMemberRef) {
  const full = `${user.firstName || ""} ${user.lastName || ""}`.trim();
  return full || user.username;
}

export function memberInitials(user: PoolMemberRef) {
  const first = user.firstName?.trim()?.[0];
  const last = user.lastName?.trim()?.[0];
  if (first || last) return `${first ?? ""}${last ?? ""}`.toUpperCase();
  return (user.username?.trim()?.[0] ?? "?").toUpperCase();
}

// Generated template names end with their own terms ("… GH₵50/day x 20 Members"); cards and dialogs show those separately.
const GENERATED_TERMS = /\s+GH₵[\d.,]+\/day\s+x\s+\d+\s+Members$/i;

/** The pool name without the contribution and member count a template name carries as a suffix. */
export function shortPoolName(name: string) {
  const trimmed = name.replace(GENERATED_TERMS, "").trim();
  return trimmed || name;
}

/** "a day", "a week"… for a contribution frequency. */
export function perPeriod(frequency: string | undefined) {
  switch (frequency?.toUpperCase()) {
    case "WEEKLY": return "a week";
    case "BI_WEEKLY": return "every two weeks";
    case "MONTHLY": return "a month";
    default: return "a day";
  }
}
