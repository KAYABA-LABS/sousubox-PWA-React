"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/session";
import { toast } from "sonner";
import { isDevMode } from "@/lib/dev";
import { notificationsApi, type NotificationItem } from "@/lib/notifications";

const PREVIEW_LIMIT = 6;
const COUNT_POLL_MS = 60_000;

/** Latest notifications and unread count for the top-bar menu. */
export function useNotificationsFeed() {
  const { userId, isLoaded } = useAuth();
  const canLoad = isLoaded && (Boolean(userId) || isDevMode());
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState(false);

  /** Refreshes only the unread badge; a failure keeps the last value. */
  const refreshCount = useCallback(async () => {
    try {
      const result = await notificationsApi.getUnreadCount();
      setUnreadCount(result.data.unreadCount);
    } catch {
      // Keep the last known count; the menu reports list errors itself.
    }
  }, []);

  /** Loads the newest notifications and the unread count for the open menu. */
  const refreshList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [feed, count] = await Promise.all([
        notificationsApi.getNotifications({ limit: PREVIEW_LIMIT }),
        notificationsApi.getUnreadCount(),
      ]);
      setItems(feed.data.items);
      setUnreadCount(count.data.unreadCount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!canLoad) return;
    // Syncs the badge with the server once on mount, then polls.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshCount();
    const timer = window.setInterval(() => void refreshCount(), COUNT_POLL_MS);
    return () => window.clearInterval(timer);
  }, [canLoad, refreshCount]);

  /** Marks one notification read in place. */
  const markOneRead = useCallback(async (id: string) => {
    try {
      await notificationsApi.markRead(id);
      setItems((current) => current.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (cause) {
      toast.error("Could not update notification", {
        description: cause instanceof Error ? cause.message : "Try again.",
      });
    }
  }, []);

  /** Marks every notification read for the whole account, not just the loaded page. */
  const markAllRead = useCallback(async () => {
    setActionPending(true);
    try {
      await notificationsApi.markAllRead();
      setItems((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read");
    } catch (cause) {
      toast.error("Could not mark notifications as read", {
        description: cause instanceof Error ? cause.message : "Try again.",
      });
    } finally {
      setActionPending(false);
    }
  }, []);

  return {
    canLoad,
    items,
    unreadCount,
    loading,
    error,
    actionPending,
    refreshList,
    markOneRead,
    markAllRead,
  };
}
