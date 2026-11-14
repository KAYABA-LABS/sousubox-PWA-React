import type { AppNotification } from "@/lib/api";
import { supportTicketHref } from "@/lib/support";

const enc = encodeURIComponent;

/**
 * Where tapping a notification goes, from its backend `action.target` (+ `params`).
 * Destinations only: the screen does its own authorization. Unknown targets fall back to the inbox.
 */
export function notificationHref(n: Pick<AppNotification, "action" | "templateKey">): string {
  const target = n.action?.target;
  const params = n.action?.params ?? {};
  const poolId = params.poolId;

  switch (target) {
    case "SUPPORT_TICKET":
      return params.ticketId ? supportTicketHref(params.ticketId) : "/support";
    case "POOL":
      // /pools/[id] forwards group pools to their own page.
      return poolId ? `/pools/${enc(poolId)}` : "/pools";
    case "GROUP_POOL":
    case "GROUP_POOL_SWAPS":
    case "GROUP_POOL_ORDER":
      // The order-acceptance banner and swap cards live on the group pool page.
      return poolId ? `/pools/group/${enc(poolId)}` : "/pools";
    case "GROUP_POOL_REQUESTS":
      return poolId ? `/moderator/pools/${enc(poolId)}?tab=requests` : "/moderator";
    case "MODERATOR_POOL":
      return poolId ? `/moderator/pools/${enc(poolId)}` : "/moderator";
    case "MODERATOR_STATUS":
      return "/moderator";
    case "MODERATOR_EARNINGS":
      return "/moderator/earnings";
    case "GROUP_POOL_DEBTS":
    case "POOL_DEBT":
      return "/pools/debts";
    case "WALLET":
      return "/dashboard";
    case "PROFILE":
    case "REFERRALS":
    case "FOLLOWERS":
      return "/profile";
    case "KYC":
      return "/kyc";
    case "FUNDING_SOURCES":
      return "/settings/linked-accounts";
    default:
      return "/inbox";
  }
}

export type NotificationIconKey =
  | "pause"
  | "play"
  | "debt"
  | "wallet"
  | "shield"
  | "warning"
  | "tier"
  | "support"
  | "order"
  | "swap"
  | "users"
  | "check"
  | "id"
  | "bell";

export type NotificationTone = "emerald" | "amber" | "red" | "primary" | "gray";

/** Icon and colour per template key; prefixes catch the rest of a family. */
const BY_KEY: Record<string, [NotificationIconKey, NotificationTone]> = {
  "pool.paused": ["pause", "amber"],
  "group_pool.paused_member": ["pause", "amber"],
  "group_pool.paused_moderator": ["pause", "amber"],
  "group_pool.pause_escalated": ["warning", "red"],
  "pool.resumed": ["play", "emerald"],
  "group_pool.resumed": ["play", "emerald"],
  "group_pool.resumed_payouts_released": ["play", "emerald"],
  "pool.payout_debt_deducted": ["debt", "amber"],
  "pool.payout_held": ["pause", "amber"],
  "pool.payout_completed": ["wallet", "emerald"],
  "pool.held_payout_released": ["wallet", "emerald"],
  "group_pool.join_auto_charged": ["wallet", "emerald"],
  "group_pool.debt_written_off_member": ["shield", "primary"],
  "group_pool.debt_written_off_debtor": ["debt", "amber"],
  "group_pool.bond_low": ["warning", "red"],
  "account.tier_changed": ["tier", "primary"],
  "support.ticket_replied": ["support", "primary"],
  "support.ticket_resolved": ["support", "emerald"],
  "group_pool.order_acceptance_reminder": ["order", "amber"],
  "group_pool.order_acceptance_pending_moderator": ["order", "amber"],
  "group_pool.order_auto_assigned": ["order", "primary"],
  "group_pool.order_changed": ["order", "primary"],
  "pool.member_defaulted": ["debt", "red"],
  "group_pool.member_defaulted": ["debt", "red"],
  "account.debt_redeemed": ["check", "emerald"],
  "account.debt_redeemed_reinstated": ["check", "emerald"],
};

const BY_PREFIX: [string, [NotificationIconKey, NotificationTone]][] = [
  ["group_pool.swap", ["swap", "primary"]],
  ["group_pool.join", ["users", "primary"]],
  ["group_pool.", ["users", "primary"]],
  ["kyc.", ["id", "primary"]],
  ["deposit.", ["wallet", "emerald"]],
  ["moderator.", ["shield", "primary"]],
  ["pool.contribution", ["wallet", "amber"]],
  ["pool.", ["users", "primary"]],
  ["support.", ["support", "primary"]],
  ["account.", ["shield", "gray"]],
];

export function notificationVisual(n: Pick<AppNotification, "templateKey" | "priority">): [NotificationIconKey, NotificationTone] {
  const key = n.templateKey ?? "";
  const known = BY_KEY[key] ?? BY_PREFIX.find(([prefix]) => key.startsWith(prefix))?.[1];
  if (known) return known;
  return n.priority === "HIGH" || n.priority === "CRITICAL" ? ["warning", "red"] : ["bell", "gray"];
}

/** Inbox filter pills, mapped onto the backend's notification categories. */
export const INBOX_FILTERS = [
  { id: "all", label: "All", category: undefined },
  { id: "pools", label: "Pools", category: "POOL" },
  { id: "payouts", label: "Payouts", category: "PAYOUT" },
  { id: "money", label: "Money", category: "TRANSACTION" },
  { id: "account", label: "Account", category: "ACCOUNT" },
  { id: "security", label: "Security", category: "SECURITY" },
] as const;

export type InboxFilterId = (typeof INBOX_FILTERS)[number]["id"];

export function formatTimeAgo(timestamp: string, now = Date.now()): string {
  const diffInMs = now - new Date(timestamp).getTime();
  if (!Number.isFinite(diffInMs)) return "";
  const minutes = Math.floor(diffInMs / 60_000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}
