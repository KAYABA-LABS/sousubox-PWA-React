"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownToLine,
  BadgeCheck,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  IdCard,
  ListOrdered,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  Repeat,
  ShieldCheck,
  TrendingUp,
  TriangleAlert,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Dock } from "@/components/dashboard/Dock";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@clerk/nextjs";
import { isDevMode } from "@/lib/dev";
import { api, type AppNotification } from "@/lib/api";
import { useRefetchOnFocus } from "@/hooks/use-refetch";
import { useNotificationStore } from "@/stores/useNotificationStore";
import { resolveGroupPoolError } from "@/lib/groupPoolErrors";
import {
  formatTimeAgo,
  INBOX_FILTERS,
  notificationHref,
  notificationVisual,
  type InboxFilterId,
  type NotificationIconKey,
  type NotificationTone,
} from "@/lib/notifications";

const PAGE_SIZE = 20;

const ICONS: Record<NotificationIconKey, React.ElementType> = {
  pause: Pause,
  play: Play,
  debt: ArrowDownToLine,
  wallet: Wallet,
  shield: ShieldCheck,
  warning: TriangleAlert,
  tier: TrendingUp,
  support: MessageCircle,
  order: ListOrdered,
  swap: Repeat,
  users: Users,
  check: CheckCircle2,
  id: IdCard,
  bell: Bell,
};

const TONES: Record<NotificationTone, { bg: string; fg: string }> = {
  emerald: { bg: "bg-emerald-50 dark:bg-emerald-500/10", fg: "text-emerald-600 dark:text-emerald-400" },
  amber: { bg: "bg-amber-100 dark:bg-amber-500/10", fg: "text-amber-700 dark:text-amber-400" },
  red: { bg: "bg-red-500/10", fg: "text-red-500 dark:text-red-400" },
  primary: { bg: "bg-[#0D4F3C]/10 dark:bg-[#156B53]/15", fg: "text-[#0D4F3C] dark:text-emerald-300" },
  gray: { bg: "bg-black/5 dark:bg-white/10", fg: "text-gray-500 dark:text-gray-400" },
};

type FeedState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; items: AppNotification[]; nextCursor: string | null; loadingMore: boolean };

export default function InboxPage() {
  const router = useRouter();
  const { userId, isLoaded } = useAuth();
  const [filter, setFilter] = useState<InboxFilterId>("all");
  const [feed, setFeed] = useState<FeedState>({ kind: "loading" });
  const [markingAll, setMarkingAll] = useState(false);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const refreshUnread = useNotificationStore((s) => s.refreshUnread);
  const decrementUnread = useNotificationStore((s) => s.decrementUnread);
  const setUnread = useNotificationStore((s) => s.setUnread);
  // Ignores responses for a filter the user has already left.
  const requestId = useRef(0);

  const signedIn = isLoaded && (!!userId || isDevMode());
  const category = INBOX_FILTERS.find((f) => f.id === filter)?.category;

  useEffect(() => {
    if (isLoaded && !userId && !isDevMode()) router.push("/signin");
  }, [isLoaded, userId, router]);

  const loadFirstPage = useCallback(() => {
    if (!signedIn) return;
    const id = ++requestId.current;
    api.listNotifications({ limit: PAGE_SIZE, category }).then(
      (res) => {
        if (id !== requestId.current) return;
        setFeed({ kind: "ready", items: res.data?.items ?? [], nextCursor: res.data?.pageInfo?.nextCursor ?? null, loadingMore: false });
      },
      (err) => {
        if (id !== requestId.current) return;
        setFeed((prev) => (prev.kind === "ready" ? prev : { kind: "error", message: resolveGroupPoolError(err).message }));
      }
    );
    refreshUnread();
  }, [signedIn, category, refreshUnread]);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);
  useRefetchOnFocus(loadFirstPage, signedIn);

  const loadMore = () => {
    if (feed.kind !== "ready" || !feed.nextCursor || feed.loadingMore) return;
    const id = requestId.current;
    setFeed({ ...feed, loadingMore: true });
    api.listNotifications({ limit: PAGE_SIZE, category, cursor: feed.nextCursor }).then(
      (res) => {
        if (id !== requestId.current) return;
        setFeed((prev) =>
          prev.kind === "ready"
            ? {
                kind: "ready",
                items: [...prev.items, ...(res.data?.items ?? []).filter((n) => !prev.items.some((p) => p.id === n.id))],
                nextCursor: res.data?.pageInfo?.nextCursor ?? null,
                loadingMore: false,
              }
            : prev
        );
      },
      (err) => {
        toast.error(resolveGroupPoolError(err).message);
        setFeed((prev) => (prev.kind === "ready" ? { ...prev, loadingMore: false } : prev));
      }
    );
  };

  const markLocallyRead = (ids: Set<string> | "all") =>
    setFeed((prev) =>
      prev.kind === "ready"
        ? {
            ...prev,
            items: prev.items.map((n) =>
              ids === "all" || ids.has(n.id) ? { ...n, isRead: true, readAt: n.readAt ?? new Date().toISOString() } : n
            ),
          }
        : prev
    );

  const openNotification = (notification: AppNotification) => {
    if (!notification.isRead) {
      markLocallyRead(new Set([notification.id]));
      decrementUnread();
      api.markNotificationRead(notification.id).catch(() => refreshUnread());
    }
    const href = notificationHref(notification);
    if (href !== "/inbox") router.push(href);
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    try {
      // Only what's on screen now; anything that arrives meanwhile stays unread.
      const newest = feed.kind === "ready" ? feed.items[0]?.createdAt : undefined;
      await api.markAllNotificationsRead(newest);
      markLocallyRead("all");
      setUnread(0);
      refreshUnread();
    } catch (err) {
      toast.error(resolveGroupPoolError(err).message);
    }
    setMarkingAll(false);
  };

  const items = feed.kind === "ready" ? feed.items : [];

  return (
    <main id="main-content" role="main" className="min-h-screen bg-[#FBF6EF] dark:bg-[#0C0F14] flex flex-col pb-32">
      <motion.header role="banner" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="px-5 pt-6 pb-4">
        <div className="flex items-center justify-between mb-4 max-w-xl mx-auto w-full">
          <div>
            <h1 className="text-2xl font-bold text-[#0C0F14] dark:text-white">Inbox</h1>
            {!!unreadCount && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {unreadCount} unread message{unreadCount !== 1 ? "s" : ""}
              </p>
            )}
          </div>
          <Button
            onClick={markAllRead}
            disabled={!unreadCount || markingAll}
            className="w-10 h-10 rounded-xl bg-white dark:bg-[#151A1F] hover:bg-gray-100 dark:hover:bg-white/5 flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Mark all as read"
          >
            {markingAll ? (
              <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
            ) : (
              <CheckCheck className="w-5 h-5 text-gray-500 dark:text-gray-400" strokeWidth={2} />
            )}
          </Button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide max-w-xl mx-auto w-full" role="tablist" aria-label="Filter notifications">
          {INBOX_FILTERS.map((f) => (
            <FilterPill
              key={f.id}
              label={f.label}
              active={filter === f.id}
              onClick={() => {
                if (filter === f.id) return;
                setFilter(f.id);
                setFeed({ kind: "loading" });
              }}
            />
          ))}
        </div>
      </motion.header>

      <section className="flex-1 px-5 py-2 max-w-xl mx-auto w-full" aria-live="polite">
        {feed.kind === "loading" ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-emerald-200 dark:border-emerald-500/20 border-t-[#0D4F3C] dark:border-t-[#156B53] rounded-full animate-spin" />
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">Loading notifications...</p>
          </div>
        ) : feed.kind === "error" ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-sm font-medium text-[#0C0F14] dark:text-white mb-1">Couldn&apos;t load your notifications</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">{feed.message}</p>
            <Button onClick={() => { setFeed({ kind: "loading" }); loadFirstPage(); }} className="rounded-full bg-[#0D4F3C] hover:bg-[#156B53] text-white text-xs px-5">
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 rounded-full bg-white dark:bg-[#151A1F] flex items-center justify-center mb-4">
              <Bell className="w-8 h-8 text-gray-500 dark:text-gray-400" strokeWidth={1.5} />
            </div>
            <p className="text-sm font-medium text-[#0C0F14] dark:text-white mb-1">No notifications</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">You&apos;re all caught up</p>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((notification) => (
              <NotificationRow key={notification.id} notification={notification} onOpen={() => openNotification(notification)} />
            ))}
            {feed.nextCursor && (
              <Button
                onClick={loadMore}
                disabled={feed.loadingMore}
                className="w-full h-11 rounded-xl bg-white dark:bg-[#151A1F] hover:bg-gray-100 dark:hover:bg-white/5 text-xs font-semibold text-[#0C0F14] dark:text-white"
              >
                {feed.loadingMore ? <Loader2 className="w-4 h-4 animate-spin" /> : "Load more"}
              </Button>
            )}
          </div>
        )}
      </section>

      <Dock activeItem="" onItemClick={(href) => router.push(href)} />
    </main>
  );
}

function NotificationRow({ notification, onOpen }: { notification: AppNotification; onOpen: () => void }) {
  const [iconKey, tone] = notificationVisual(notification);
  const Icon = ICONS[iconKey];
  const colors = TONES[tone];
  const unread = !notification.isRead;
  return (
    <button
      onClick={onOpen}
      className={`w-full text-left bg-white dark:bg-[#151A1F] rounded-2xl p-4 hover:bg-gray-100 dark:hover:bg-white/5 transition-all relative overflow-hidden ${
        unread ? "ring-1 ring-[#0D4F3C]/30 dark:ring-[#156B53]/30" : ""
      }`}
    >
      {unread && <div className="absolute left-0 top-0 bottom-0 w-1 bg-linear-to-b from-[#0D4F3C] to-[#156B53]" />}
      <div className="flex items-start gap-3.5">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${colors.bg}`}>
          <Icon className={`w-5 h-5 ${colors.fg}`} strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              {notification.category.toLowerCase()}
            </span>
            <span className="text-gray-500 dark:text-gray-400">•</span>
            <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatTimeAgo(notification.createdAt)}
            </span>
            {unread && (
              <Badge className="px-1.5 py-0.5 bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 text-[9px] font-bold uppercase tracking-wider rounded">
                New
              </Badge>
            )}
          </div>
          <h3 className={`text-sm font-bold mb-1.5 ${unread ? "text-[#0C0F14] dark:text-white" : "text-gray-700 dark:text-gray-300"}`}>
            {notification.title}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{notification.message}</p>
          {notification.action?.label && (
            <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#0D4F3C] dark:text-emerald-300">
              <BadgeCheck className="w-3.5 h-3.5" /> {notification.action.label}
            </p>
          )}
        </div>
      </div>
    </button>
  );
}

function FilterPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <Button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
        active
          ? "bg-[#0D4F3C] text-white"
          : "bg-white dark:bg-[#151A1F] text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5"
      }`}
    >
      {label}
    </Button>
  );
}
