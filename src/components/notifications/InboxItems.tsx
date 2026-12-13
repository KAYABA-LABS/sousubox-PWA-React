"use client";

import { RefreshCw } from "lucide-react";
import { Badge, Button, Skeleton } from "@/components/ds";
import type { NotificationItem } from "@/lib/notifications";
import { categoryLabel, formatTimeAgo, notificationTone } from "@/lib/notification-presentation";
import { cn } from "@/lib/utils";

const listClass = "overflow-hidden rounded-sb-card border border-sb-line bg-sb-surface shadow-sb-card";

interface NotificationRowProps {
  notification: NotificationItem;
  onOpen: (item: NotificationItem) => void;
  onMarkRead: (item: NotificationItem) => void;
}

/** "Pool" from "POOL", sentence-cased for the meta line. */
function categoryName(category: string) {
  const label = categoryLabel(category);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** One notification: unread mark, priority only when it matters, title, message, then its action and read control. */
export function NotificationRow({ notification, onOpen, onMarkRead }: NotificationRowProps) {
  const tone = notificationTone(notification.priority);
  const unread = !notification.isRead;
  return (
    <article className="relative grid grid-cols-[0.75rem_minmax(0,1fr)] gap-x-3 px-5 py-5 sm:px-6">
      <span aria-hidden="true" className={cn("mt-2 size-2 rounded-full", unread ? "bg-sb-brand-500" : "bg-transparent")} />
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-sb-ink-2">
          {tone === "alert" && <Badge tone="danger" dot>Urgent</Badge>}
          {tone === "warning" && <Badge tone="warning" dot>Important</Badge>}
          <span>{categoryName(notification.category)}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={notification.createdAt}>{formatTimeAgo(notification.createdAt)}</time>
          {unread && <span className="sr-only">, unread</span>}
        </p>
        <h2 className={cn("mt-1.5 text-[15px] leading-snug text-balance text-sb-ink", unread ? "font-semibold" : "font-medium")}>{notification.title}</h2>
        <p className="mt-1 max-w-[65ch] text-[14px] leading-relaxed text-pretty text-sb-ink-2">{notification.message}</p>
        {(notification.action || unread) && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {notification.action && (
              <Button variant="outline" size="sm" className="h-11 sm:h-9" onClick={() => onOpen(notification)}>
                {notification.action.label}
              </Button>
            )}
            {unread && (
              <button
                type="button"
                onClick={() => onMarkRead(notification)}
                aria-label={`Mark “${notification.title}” as read`}
                className={cn(!notification.action && "-ml-3", "inline-flex h-11 items-center rounded-full px-3 text-[13px] font-semibold text-sb-ink-2 transition-colors hover:bg-sb-surface-2 hover:text-sb-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-500 sm:h-9")}
              >
                Mark as read
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

/** The notifications as one ruled list, newest first. */
export function NotificationList({ items, onOpen, onMarkRead }: { items: NotificationItem[] } & Omit<NotificationRowProps, "notification">) {
  return (
    <ul className={cn(listClass, "divide-y divide-sb-line")}>
      {items.map((item) => (
        <li key={item.id}>
          <NotificationRow notification={item} onOpen={onOpen} onMarkRead={onMarkRead} />
        </li>
      ))}
    </ul>
  );
}

/** Loading placeholder shaped like three notification rows. */
export function InboxSkeleton() {
  return (
    <div role="status" className={cn(listClass, "divide-y divide-sb-line")}>
      <span className="sr-only">Loading notifications…</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="grid grid-cols-[0.75rem_minmax(0,1fr)] gap-x-3 px-5 py-5 sm:px-6">
          <span />
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="h-4 w-11/12" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Load failure in plain words, with a retry; the technical cause stays out of the message. */
export function InboxError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className={cn(listClass, "px-6 py-10 text-center")}>
      <h2 className="text-[16px] font-semibold text-sb-ink">Notifications couldn’t load</h2>
      <p className="mx-auto mt-1 max-w-sm text-[14px] text-pretty text-sb-ink-2">Something went wrong on our side. Check your connection and try again.</p>
      <Button variant="outline" icon={RefreshCw} onClick={onRetry} className="mt-5">
        Try again
      </Button>
    </div>
  );
}

/** Empty inbox, worded for the active read filter. */
export function InboxEmpty({ unreadOnly }: { unreadOnly: boolean }) {
  return (
    <div className={cn(listClass, "px-6 py-12 text-center")}>
      <h2 className="text-[16px] font-semibold text-sb-ink">{unreadOnly ? "You’re all caught up" : "No notifications yet"}</h2>
      <p className="mx-auto mt-1 max-w-sm text-[14px] text-pretty text-sb-ink-2">
        {unreadOnly ? "New updates will appear here." : "Contributions, payouts and pool updates will appear here."}
      </p>
    </div>
  );
}
