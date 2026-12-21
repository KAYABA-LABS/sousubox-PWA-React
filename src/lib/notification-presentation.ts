import { Bell, ShieldAlert, TriangleAlert, type LucideIcon } from "lucide-react";
import type { NotificationAction, NotificationPriority, NotificationTarget } from "@/lib/notifications";

export type NotificationTone = "alert" | "warning" | "normal";

interface ToneStyle {
  label: string;
  icon: LucideIcon;
  /** Icon tile background and icon colour. */
  iconWrap: string;
  /** Text colour for the tone label. */
  text: string;
  /** Left accent bar on unread items. */
  bar: string;
}

/** Colour and icon per tone, all from the sb-* design tokens. */
export const TONE_STYLES: Record<NotificationTone, ToneStyle> = {
  alert: {
    label: "Alert",
    icon: ShieldAlert,
    iconWrap: "bg-sb-danger-tint text-sb-danger",
    text: "text-sb-danger",
    bar: "bg-sb-danger",
  },
  warning: {
    label: "Warning",
    icon: TriangleAlert,
    iconWrap: "bg-sb-amber-tint text-sb-amber",
    text: "text-sb-amber",
    bar: "bg-sb-amber",
  },
  normal: {
    label: "Info",
    icon: Bell,
    iconWrap: "bg-sb-tint text-sb-brand-700",
    text: "text-sb-brand-700",
    bar: "bg-sb-brand-600",
  },
};

/** CRITICAL is an alert, HIGH a warning, and LOW or MEDIUM normal. */
export function notificationTone(priority: NotificationPriority): NotificationTone {
  if (priority === "CRITICAL") return "alert";
  if (priority === "HIGH") return "warning";
  return "normal";
}

/** Route for a notification's action, or null when there is no action or it has no screen yet. */
const DESTINATIONS: Partial<Record<NotificationTarget, (params: Record<string, string>) => string>> = {
  WALLET: () => "/dashboard",
  PROFILE: () => "/profile",
  KYC: () => "/kyc",
  FUNDING_SOURCES: () => "/settings/linked-accounts",
  POOL: (params) => (params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools"),
  GROUP_POOL: (params) => (params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools"),
  GROUP_POOL_REQUESTS: (params) => (params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools"),
  GROUP_POOL_ORDER: (params) => (params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools"),
  GROUP_POOL_SWAPS: (params) => (params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools"),
  MODERATOR_POOL: (params) => (params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools"),
  POOL_DEBT: () => "/pools",
  GROUP_POOL_DEBTS: () => "/pools",
  REFERRALS: () => "/profile",
  FOLLOWERS: () => "/profile",
  NOTIFICATIONS: () => "/inbox",
  SUPPORT_TICKET: (params) => (params.ticketId ? `/support/${encodeURIComponent(params.ticketId)}` : "/support"),
};

/** Route a notification's action should open, or null when it has none. */
export function notificationHref(action: NotificationAction | null): string | null {
  if (!action) return null;
  const destination = DESTINATIONS[action.target];
  return destination ? destination(action.params) : null;
}

/** Short relative time such as "5m ago" or "3d ago". */
export function formatTimeAgo(timestamp: string): string {
  const timestampMs = new Date(timestamp).getTime();
  if (!Number.isFinite(timestampMs)) return "";
  const diffInMinutes = Math.max(0, Math.floor((Date.now() - timestampMs) / 60_000));
  if (diffInMinutes < 1) return "Just now";
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;
  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) return `${diffInWeeks}w ago`;
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) return `${diffInMonths}mo ago`;
  return `${Math.floor(diffInDays / 365)}y ago`;
}

/** Category label such as "pool" or "social" from a backend category. */
export function categoryLabel(category: string): string {
  return category.toLowerCase().replaceAll("_", " ");
}
