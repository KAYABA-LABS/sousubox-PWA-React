"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, CheckCheck, RefreshCw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EmptyNote, Skeleton } from "@/components/ds";
import { cn } from "@/lib/utils";
import type { NotificationItem } from "@/lib/notifications";
import { categoryLabel, formatTimeAgo, notificationHref, notificationTone, TONE_STYLES } from "@/lib/notification-presentation";
import { useNotificationsFeed } from "./useNotificationsFeed";

/** One notification row: tone icon, title, message and time. Clicking marks it read and opens its screen. */
function NotificationRow({ item, onOpen }: { item: NotificationItem; onOpen: (item: NotificationItem) => void }) {
  const tone = TONE_STYLES[notificationTone(item.priority)];
  const Icon = tone.icon;
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(item)}
        className={cn(
          "relative flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-sb-surface-2 focus-visible:outline-2 focus-visible:outline-sb-brand-500",
          !item.isRead && "bg-sb-surface-2/60",
        )}
      >
        {!item.isRead && <span aria-hidden="true" className={cn("absolute inset-y-3 left-0 w-1 rounded-full", tone.bar)} />}
        <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl", tone.iconWrap)}>
          <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className={cn("text-[10px] font-bold tracking-wider uppercase", tone.text)}>{tone.label}</span>
            <span aria-hidden="true" className="text-sb-ink-3">·</span>
            <span className="text-[11px] text-sb-ink-2">{formatTimeAgo(item.createdAt)}</span>
            {!item.isRead && <span className="ml-auto size-2 rounded-full bg-sb-brand-600" aria-label="Unread" />}
          </span>
          <span className={cn("mt-0.5 block truncate text-[14px] text-sb-ink", !item.isRead ? "font-semibold" : "font-medium")}>
            {item.title}
          </span>
          <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-sb-ink-2">{item.message}</span>
          <span className="sr-only">{categoryLabel(item.category)}</span>
        </span>
      </button>
    </li>
  );
}

/** Bell button with an unread badge that opens the latest notifications. */
export function NotificationsMenu() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const feed = useNotificationsFeed();
  const badge = feed.unreadCount > 99 ? "99+" : String(feed.unreadCount);

  /** Opens the menu and refreshes its list. */
  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) void feed.refreshList();
  };

  /** Marks an item read, then opens its screen when it has one. */
  const openItem = async (item: NotificationItem) => {
    if (!item.isRead) await feed.markOneRead(item.id);
    const href = notificationHref(item.action);
    if (href) {
      setOpen(false);
      router.push(href);
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        aria-label={feed.unreadCount > 0 ? `Notifications, ${feed.unreadCount} unread` : "Notifications"}
        className="relative flex size-11 items-center justify-center rounded-full text-sb-ink transition-colors hover:bg-sb-surface-2 focus-visible:outline-2 focus-visible:outline-sb-brand-500"
      >
        <Bell aria-hidden="true" className="size-6" strokeWidth={1.6} />
        {feed.unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-sb-danger px-1 text-[10px] leading-none font-bold text-white"
          >
            {badge}
          </span>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={10}
        className="w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-2xl border-sb-line bg-sb-surface p-0 text-sb-ink shadow-(--sb-shadow-pop)"
      >
        <div className="flex items-center justify-between gap-3 border-b border-sb-line px-4 py-3">
          <div>
            <h2 className="text-[15px] font-semibold text-sb-ink">Notifications</h2>
            <p className="text-[12px] text-sb-ink-2">
              {feed.error ? "Updates unavailable" : feed.unreadCount === 0 ? "You're all caught up" : `${feed.unreadCount} unread`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void feed.markAllRead()}
            disabled={feed.unreadCount === 0 || feed.actionPending}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-sb-danger-tint px-3 text-[12px] font-semibold text-sb-danger transition-colors hover:bg-sb-danger hover:text-white focus-visible:outline-2 focus-visible:outline-sb-danger disabled:pointer-events-none disabled:opacity-45"
          >
            <CheckCheck aria-hidden="true" className="size-3.5" />
            Mark all as read
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2" aria-busy={feed.loading}>
          {feed.loading && feed.items.length === 0 ? (
            <div className="flex flex-col gap-2 p-2" role="status" aria-label="Loading notifications">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : feed.error ? (
            <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
              <p className="text-sm text-sb-ink-2">{feed.error}</p>
              <button
                type="button"
                onClick={() => void feed.refreshList()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-sb-line px-3 text-[13px] font-semibold text-sb-ink hover:bg-sb-surface-2"
              >
                <RefreshCw aria-hidden="true" className="size-3.5" /> Try again
              </button>
            </div>
          ) : feed.items.length === 0 ? (
            <EmptyNote>No notifications yet. Updates about your pools and account appear here.</EmptyNote>
          ) : (
            <ul className="flex flex-col gap-1">
              {feed.items.map((item) => (
                <NotificationRow key={item.id} item={item} onOpen={openItem} />
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-sb-line px-4 py-2.5 text-center">
          <Link
            href="/inbox"
            onClick={() => setOpen(false)}
            className="inline-flex min-h-10 w-full items-center justify-center rounded-full text-[14px] font-semibold text-sb-brand-700 hover:bg-sb-tint focus-visible:outline-2 focus-visible:outline-sb-brand-500"
          >
            View all notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
