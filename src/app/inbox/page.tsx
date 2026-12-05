"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/session";
import { toast } from "sonner";
import {
  Bell,
  CheckCheck,
  Clock,
  ExternalLink,
  LoaderCircle,
  RefreshCw,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { MobileNav } from "@/components/shell/AppShell";
import { Button } from "@/components/ui/button";
import { isDevMode } from "@/lib/dev";
import {
  notificationsApi,
  type NotificationCategory,
  type NotificationItem,
  type NotificationTarget,
} from "@/lib/notifications";

type CategoryFilter = "ALL" | NotificationCategory;
type StatusFilter = "all" | "unread" | "read";

const CATEGORY_FILTERS: Array<{ value: CategoryFilter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "SYSTEM", label: "System" },
  { value: "ACCOUNT", label: "Account" },
  { value: "TRANSACTION", label: "Transactions" },
  { value: "POOL", label: "Pools" },
  { value: "CONTRIBUTION", label: "Contributions" },
  { value: "PAYOUT", label: "Payouts" },
  { value: "DISPUTE", label: "Disputes" },
  { value: "SECURITY", label: "Security" },
  { value: "SOCIAL", label: "Social" },
];

const DESTINATIONS: Partial<Record<NotificationTarget, (params: Record<string, string>) => string>> = {
  WALLET: () => "/dashboard",
  PROFILE: () => "/profile",
  KYC: () => "/kyc",
  FUNDING_SOURCES: () => "/settings/linked-accounts",
  POOL: (params) => params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools",
  GROUP_POOL: (params) => params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools",
  GROUP_POOL_REQUESTS: (params) => params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools",
  GROUP_POOL_ORDER: (params) => params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools",
  GROUP_POOL_SWAPS: (params) => params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools",
  MODERATOR_POOL: (params) => params.poolId ? `/pools/${encodeURIComponent(params.poolId)}` : "/pools",
  POOL_DEBT: () => "/pools",
  GROUP_POOL_DEBTS: () => "/pools",
  REFERRALS: () => "/profile",
  FOLLOWERS: () => "/profile",
  NOTIFICATIONS: () => "/inbox",
  SUPPORT_TICKET: (params) => params.ticketId ? `/support/${encodeURIComponent(params.ticketId)}` : "/support",
};

function formatTimeAgo(timestamp: string): string {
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

function categoryLabel(category: NotificationCategory): string {
  return category.toLowerCase().replaceAll("_", " ");
}

function priorityClass(priority: NotificationItem["priority"]): string {
  return priority === "HIGH" || priority === "CRITICAL"
    ? "text-red-600 dark:text-red-400"
    : "text-sb-ink-2";
}

export default function InboxPage() {
  const router = useRouter();
  const { userId, isLoaded } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [actionPending, setActionPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const requestIdRef = useRef(0);
  const pendingReadIds = useRef(new Set<string>());

  const loadNotifications = useCallback(async (cursor?: string, append = false) => {
    const requestId = ++requestIdRef.current;
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setError(null);
      setNotifications([]);
      setNextCursor(null);
      setHasMore(false);
    }

    try {
      const [feed, unread] = await Promise.all([
        notificationsApi.getNotifications({
          limit: 20,
          ...(cursor ? { cursor } : {}),
          status,
          ...(category === "ALL" ? {} : { category }),
        }),
        append ? Promise.resolve(null) : notificationsApi.getUnreadCount(),
      ]);
      if (requestId !== requestIdRef.current) return;
      // A malformed page yields no items rather than crashing the whole inbox.
      const page = feed.data;
      const pageItems = Array.isArray(page?.items) ? page.items : [];
      setNotifications((current) => {
        const items = append ? [...current, ...pageItems] : pageItems;
        return [...new Map(items.map((item) => [item.id, item])).values()];
      });
      setNextCursor(page?.pageInfo?.nextCursor ?? null);
      setHasMore(page?.pageInfo?.hasMore ?? false);
      if (unread) setUnreadCount(unread.data.unreadCount);
    } catch (cause) {
      if (requestId !== requestIdRef.current) return;
      const message = cause instanceof Error ? cause.message : "Could not load notifications.";
      if (append) toast.error("Could not load more notifications", { description: message });
      else setError(message);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [category, status]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!userId && !isDevMode()) {
      router.replace("/signin");
      return;
    }
    void loadNotifications();
  }, [userId, isLoaded, router, loadNotifications]);

  const handleMarkAllRead = async () => {
    if (actionPending || unreadCount === 0) return;
    setActionPending(true);
    try {
      const result = await notificationsApi.markAllRead();
      requestIdRef.current += 1;
      setLoading(false);
      setLoadingMore(false);
      setNotifications((current) => current.filter((item) => item.isRead));
      if (status === "unread") {
        setNextCursor(null);
        setHasMore(false);
      }
      setUnreadCount((count) => Math.max(0, count - result.data.updated));
      toast.success("All notifications marked as read");
    } catch (cause) {
      toast.error("Could not mark notifications as read", {
        description: cause instanceof Error ? cause.message : "Try again.",
      });
    } finally {
      setActionPending(false);
    }
  };

  const openNotification = async (item: NotificationItem) => {
    const action = item.action;
    const destination = action ? DESTINATIONS[action.target] : undefined;
    if (action && !destination) {
      toast.info("This notification has no available destination yet");
      return;
    }

    if (!item.isRead && !pendingReadIds.current.has(item.id)) {
      pendingReadIds.current.add(item.id);
      try {
        await notificationsApi.markRead(item.id);
        setNotifications((current) => status === "unread"
          ? current.filter((notification) => notification.id !== item.id)
          : current.map((notification) => notification.id === item.id
            ? { ...notification, isRead: true }
            : notification,
          ),
        );
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch (cause) {
        toast.error("Could not update notification", {
          description: cause instanceof Error ? cause.message : "Try again.",
        });
        return;
      } finally {
        pendingReadIds.current.delete(item.id);
      }
    }

    if (action && destination) router.push(destination(action.params));
  };

  const markRead = async (item: NotificationItem) => {
    if (item.isRead || pendingReadIds.current.has(item.id)) return;
    pendingReadIds.current.add(item.id);
    try {
      await notificationsApi.markRead(item.id);
      setNotifications((current) => status === "unread"
        ? current.filter((notification) => notification.id !== item.id)
        : current.map((notification) => notification.id === item.id
          ? { ...notification, isRead: true }
          : notification,
        ),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (cause) {
      toast.error("Could not update notification", {
        description: cause instanceof Error ? cause.message : "Try again.",
      });
    } finally {
      pendingReadIds.current.delete(item.id);
    }
  };

  const selectedCategory = CATEGORY_FILTERS.find((option) => option.value === category)?.label ?? "All";

  return (
    <div className="min-h-dvh bg-sb-canvas pb-28 lg:pb-8">
      <main id="main-content" className="mx-auto w-full max-w-4xl px-4 pt-6 sm:px-6 lg:px-8">
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-sb-ink">Inbox</h1>
              <p className="mt-1 text-sm text-sb-ink-2" aria-live="polite">
                {unreadCount} unread {unreadCount === 1 ? "notification" : "notifications"}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0 || actionPending || loading}
              className="size-11 shrink-0 rounded-xl border-sb-line bg-sb-surface px-0 text-sb-ink hover:bg-sb-surface-2"
              aria-label="Mark all notifications as read"
            >
              {actionPending ? <LoaderCircle className="size-5 animate-spin" /> : <CheckCheck aria-hidden="true" className="size-5" />}
            </Button>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide" role="group" aria-label="Filter by category">
              {CATEGORY_FILTERS.map((option) => {
                const active = category === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(option.value)}
                    className={`min-h-10 shrink-0 rounded-full px-4 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-500 ${active ? "bg-sb-brand-800 text-white" : "bg-sb-surface text-sb-ink-2 hover:bg-sb-surface-2"}`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <label className="sr-only" htmlFor="inbox-status">Filter notifications by read status</label>
            <select
              id="inbox-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as StatusFilter)}
              className="h-10 w-full rounded-xl border border-sb-line bg-sb-surface px-3 text-sm text-sb-ink sm:w-auto"
            >
              <option value="all">All statuses</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </select>
          </div>
          <p className="mt-2 text-xs text-sb-ink-2">
            {selectedCategory} · {status === "all" ? "All statuses" : status === "unread" ? "Unread only" : "Read only"}
          </p>
        </motion.header>

        <section aria-label="Notifications" aria-busy={loading || loadingMore}>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20" role="status">
              <LoaderCircle className="size-8 animate-spin text-sb-brand-600" aria-hidden="true" />
              <p className="mt-3 text-sm text-sb-ink-2">Loading notifications…</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-sb-line bg-sb-surface px-5 py-8 text-center">
              <ShieldAlert className="mx-auto size-8 text-sb-ink-2" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-sb-ink">Notifications couldn’t load</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-sb-ink-2">{error}</p>
              <Button type="button" variant="outline" onClick={() => void loadNotifications()} className="mt-4 gap-2">
                <RefreshCw aria-hidden="true" className="size-4" /> Try again
              </Button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="rounded-2xl border border-sb-line bg-sb-surface px-5 py-14 text-center">
              <Bell className="mx-auto size-9 text-sb-ink-2" strokeWidth={1.5} aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-sb-ink">
                {status === "unread" ? "You’re all caught up" : "No notifications yet"}
              </h2>
              <p className="mt-1 text-sm text-sb-ink-2">
                {status === "unread" ? "New updates will appear here." : "Updates about your account and pools will appear here."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification, index) => {
                const isUrgent = notification.priority === "HIGH" || notification.priority === "CRITICAL";
                return (
                  <motion.article
                    key={notification.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index, 6) * 0.04 }}
                    className={`relative overflow-hidden rounded-2xl border bg-sb-surface p-4 sm:p-5 ${notification.isRead ? "border-sb-line" : "border-sb-brand-600/30"}`}
                  >
                    {!notification.isRead && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-sb-brand-600" />}
                    <div className="flex items-start gap-3.5 pl-1">
                      <div className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ${isUrgent ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-sb-tint text-sb-brand-700 dark:bg-sb-brand-500/10 dark:text-sb-brand-400"}`}>
                        {isUrgent ? <ShieldAlert aria-hidden="true" className="size-5" /> : notification.category === "TRANSACTION" || notification.category === "PAYOUT" ? <Wallet aria-hidden="true" className="size-5" /> : <Bell aria-hidden="true" className="size-5" />}
                      </div>
                      <div className="min-w-0 flex-1 pr-1">
                        <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className={`text-[10px] font-semibold uppercase tracking-wider ${priorityClass(notification.priority)}`}>
                            {notification.priority === "LOW" ? categoryLabel(notification.category) : `${notification.priority.toLowerCase()} · ${categoryLabel(notification.category)}`}
                          </span>
                          <span aria-hidden="true" className="text-sb-ink-3">·</span>
                          <time dateTime={notification.createdAt} className="inline-flex items-center gap-1 text-xs text-sb-ink-2">
                            <Clock aria-hidden="true" className="size-3" /> {formatTimeAgo(notification.createdAt)}
                          </time>
                          {!notification.isRead && <span className="rounded-full bg-sb-tint px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sb-brand-700 dark:bg-sb-brand-500/10 dark:text-sb-brand-300">New</span>}
                        </div>
                        <h2 className="text-sm font-semibold text-sb-ink">{notification.title}</h2>
                        <p className="mt-1 text-sm leading-relaxed text-sb-ink-2">{notification.message}</p>
                        {notification.action && (
                          <Button
                            type="button"
                            variant="link"
                            onClick={() => void openNotification(notification)}
                            className="mt-2 h-auto min-h-10 gap-1 px-0 py-1 text-sm text-sb-brand-700 dark:text-sb-brand-300"
                          >
                            {notification.action.label}
                            <ExternalLink aria-hidden="true" className="size-3.5" />
                          </Button>
                        )}
                      </div>
                      {!notification.isRead && (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => void markRead(notification)}
                          aria-label={`Mark “${notification.title}” as read`}
                          className="min-h-10 shrink-0 px-2 text-xs text-sb-ink-2"
                        >
                          Mark read
                        </Button>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}

          {!loading && !error && hasMore && (
            <div className="flex justify-center py-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => nextCursor && void loadNotifications(nextCursor, true)}
                disabled={loadingMore || !nextCursor}
                className="min-h-11 min-w-40 gap-2"
              >
                {loadingMore ? <><LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Loading…</> : "Load more"}
              </Button>
            </div>
          )}
        </section>
      </main>
      <MobileNav />
    </div>
  );
}
