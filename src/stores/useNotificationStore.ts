import { create } from "zustand";
import { api } from "@/lib/api";

interface NotificationState {
  /** null until the first successful fetch (or when notifications aren't reachable, e.g. no session). */
  unreadCount: number | null;
  refreshUnread: () => Promise<void>;
  setUnread: (count: number) => void;
  decrementUnread: () => void;
}

/** Shared unread count so the dashboard bell updates when the inbox marks things read. */
export const useNotificationStore = create<NotificationState>((set) => ({
  unreadCount: null,
  refreshUnread: async () => {
    try {
      const res = await api.getUnreadNotificationCount();
      if (res.success && typeof res.data?.unreadCount === "number") set({ unreadCount: res.data.unreadCount });
    } catch {
      // Badge is best-effort; 401s are handled globally.
    }
  },
  setUnread: (count) => set({ unreadCount: Math.max(0, count) }),
  decrementUnread: () => set((s) => ({ unreadCount: s.unreadCount === null ? null : Math.max(0, s.unreadCount - 1) })),
}));
