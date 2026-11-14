"use client";

import { useEffect } from "react";
import { useNotificationStore } from "@/stores/useNotificationStore";
import { useRefetchOnFocus, useVisiblePolling } from "@/hooks/use-refetch";

/**
 * The unread notification count for nav badges. Polls every minute while visible,
 * matching the backend's 60s unread-count cache (OP-03).
 */
export function useUnreadNotifications(enabled = true) {
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const refresh = useNotificationStore((s) => s.refreshUnread);

  useEffect(() => {
    if (enabled) refresh();
  }, [enabled, refresh]);
  useRefetchOnFocus(refresh, enabled);
  useVisiblePolling(refresh, enabled, 60_000);

  return unreadCount;
}
