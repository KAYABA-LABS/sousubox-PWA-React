"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/session";
import { toast } from "sonner";
import { CheckCheck, LoaderCircle } from "lucide-react";
import { MobileNav } from "@/components/shell/AppShell";
import { Button } from "@/components/ui/button";
import { InboxEmpty, InboxError, InboxSkeleton, NotificationList } from "@/components/notifications/InboxItems";
import {
  notificationsApi,
  type NotificationCategory,
  type NotificationItem,
} from "@/lib/notifications";
import { notificationHref } from "@/lib/notification-presentation";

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

/** Inbox: every notification, filterable by category and read state, with mark-as-read. */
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
    if (!userId) {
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
      // Under "Unread" the list empties; otherwise rows stay visible, now marked read.
      setNotifications((current) => status === "unread" ? [] : current.map((item) => ({ ...item, isRead: true })));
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
    const href = notificationHref(action);
    if (action && !href) {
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

    if (href) router.push(href);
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

  return (
    <div className="min-h-dvh bg-sb-canvas pb-28 lg:pb-8">
      <main id="main-content" className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6 lg:px-8 lg:pt-10">
        <header className="mb-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em] text-sb-ink">Inbox</h1>
              <p className="mt-1 text-[14px] text-sb-ink-2" aria-live="polite">
                {loading ? "Checking for updates…" : unreadCount === 0 ? "Nothing unread" : `${unreadCount} unread`}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0 || actionPending || loading}
              className="h-11 shrink-0 gap-2 rounded-full border-sb-line-strong bg-sb-surface px-4 text-[14px] font-semibold text-sb-ink hover:bg-sb-surface-2"
            >
              {actionPending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <CheckCheck aria-hidden="true" className="size-4" />}
              <span className="max-sm:sr-only">Mark all as read</span>
            </Button>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-hide sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="group" aria-label="Filter by category">
              {CATEGORY_FILTERS.map((option) => {
                const active = category === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(option.value)}
                    className={`h-11 shrink-0 rounded-full px-4 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-500 ${active ? "bg-sb-brand-900 text-white dark:bg-sb-brand-700" : "border border-sb-line-strong bg-sb-surface text-sb-ink-2 hover:text-sb-ink"}`}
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
              className="h-11 w-full shrink-0 rounded-full border border-sb-line-strong bg-sb-surface px-4 text-[14px] text-sb-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-500 sm:w-auto"
            >
              <option value="all">All</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </select>
          </div>
        </header>

        <section aria-label="Notifications" aria-busy={loading || loadingMore}>
          {loading ? (
            <InboxSkeleton />
          ) : error ? (
            <InboxError onRetry={() => void loadNotifications()} />
          ) : notifications.length === 0 ? (
            <InboxEmpty unreadOnly={status === "unread"} />
          ) : (
            <NotificationList items={notifications} onOpen={(item) => void openNotification(item)} onMarkRead={(item) => void markRead(item)} />
          )}

          {!loading && !error && hasMore && (
            <div className="flex justify-center py-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => nextCursor && void loadNotifications(nextCursor, true)}
                disabled={loadingMore || !nextCursor}
                className="min-h-11 min-w-40 gap-2 rounded-full"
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
