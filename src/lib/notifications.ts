import { ApiError, getApiAuthToken, getApiUserId, type BackendEnvelope } from "@/lib/api";

export type NotificationCategory =
  | "SYSTEM"
  | "ACCOUNT"
  | "TRANSACTION"
  | "POOL"
  | "CONTRIBUTION"
  | "PAYOUT"
  | "DISPUTE"
  | "SECURITY"
  | "SOCIAL";

export type NotificationPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type NotificationTarget =
  | "WALLET"
  | "PROFILE"
  | "KYC"
  | "FUNDING_SOURCES"
  | "POOL"
  | "GROUP_POOL"
  | "GROUP_POOL_REQUESTS"
  | "GROUP_POOL_ORDER"
  | "GROUP_POOL_SWAPS"
  | "GROUP_POOL_DEBTS"
  | "MODERATOR_POOL"
  | "MODERATOR_STATUS"
  | "MODERATOR_EARNINGS"
  | "POOL_DEBT"
  | "REFERRALS"
  | "FOLLOWERS"
  | "NOTIFICATIONS"
  | "SUPPORT_TICKET";

export interface NotificationAction {
  label: string;
  target: NotificationTarget;
  params: Record<string, string>;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  eventType: string | null;
  templateKey: string | null;
  action: NotificationAction | null;
  entity: { type: string; id: string } | null;
}

export interface NotificationPage {
  items: NotificationItem[];
  pageInfo: {
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
  };
}

export type NotificationStatus = "all" | "unread" | "read";

export interface NotificationListParams {
  limit?: number;
  cursor?: string;
  status?: NotificationStatus;
  category?: NotificationCategory;
}

export interface NotificationUnreadCount {
  unreadCount: number;
}

export interface MarkNotificationsReadResult {
  updated: number;
}

async function notificationFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getApiAuthToken();
  // Local dev bypass has no Clerk token; the backend accepts this header only when ALLOW_DEV_USER_HEADER is set.
  const devUserId = process.env.NEXT_PUBLIC_DEV_BYPASS === "true" ? getApiUserId() : null;
  const response = await fetch(`/api/backend${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(devUserId ? { "X-Dev-User-Id": devUserId } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const details = body.details ?? body.errors;
    const message = body.message || body.error || `API error ${response.status}`;
    throw new ApiError(
      details ? `${message}: ${typeof details === "string" ? details : JSON.stringify(details)}` : message,
      body.error,
    );
  }

  return response.json();
}

export const notificationsApi = {
  getNotifications(params: NotificationListParams = {}) {
    const query = new URLSearchParams();
    if (params.limit !== undefined) query.set("limit", String(params.limit));
    if (params.cursor) query.set("cursor", params.cursor);
    if (params.status) query.set("status", params.status);
    if (params.category) query.set("category", params.category);
    const suffix = query.size ? `?${query.toString()}` : "";
    return notificationFetch<BackendEnvelope<NotificationPage>>(`/notifications${suffix}`);
  },

  getUnreadCount() {
    return notificationFetch<BackendEnvelope<NotificationUnreadCount>>("/notifications/unread-count");
  },

  markRead(notificationId: string) {
    return notificationFetch<BackendEnvelope<NotificationItem>>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
      { method: "PATCH" },
    );
  },

  markAllRead(before?: string) {
    return notificationFetch<BackendEnvelope<MarkNotificationsReadResult>>("/notifications/read-all", {
      method: "PATCH",
      body: JSON.stringify(before ? { before } : {}),
    });
  },
};
