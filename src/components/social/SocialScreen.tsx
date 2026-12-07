"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, ShieldCheck, UserCheck, UserPlus, UsersRound } from "lucide-react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { getFollowers, getFollowing, getSuggestedUsers, getTrustCircle, followUser, unfollowUser, type SocialPagination, type SocialUser } from "@/services/socialService";
import { ApiError } from "@/lib/api";
import { initialsOf } from "@/lib/format";
import { Button, Card, CardHeader, EmptyNote, InitialsAvatar, PageHeading, Skeleton } from "@/components/ds";

type SocialTab = "suggestions" | "followers" | "following" | "trust";
const TABS: { id: SocialTab; label: string; description: string }[] = [
  { id: "suggestions", label: "Suggestions", description: "People you share an active savings circle with." },
  { id: "followers", label: "Followers", description: "People who follow your profile." },
  { id: "following", label: "Following", description: "People you follow." },
  { id: "trust", label: "Trust circle", description: "People you follow who also follow you." },
];
const PAGE_SIZE = 20;

function displayName(user: SocialUser) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || user.username || "Sousubox member";
}

function PersonRow({ user, action, pending, disabled, onAction }: { user: SocialUser; action?: "follow" | "unfollow"; pending: boolean; disabled: boolean; onAction: () => void }) {
  const fullName = displayName(user);
  return (
    <li className="flex min-w-0 items-center gap-3 border-b border-sb-line py-4 last:border-b-0">
      <InitialsAvatar initials={initialsOf(user.firstName, user.lastName) || fullName.slice(0, 1).toUpperCase()} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-sb-ink">{fullName}</p>
        <p className="truncate text-[13px] text-sb-ink-2">
          {user.username ? `@${user.username}` : user.tier ? user.tier.replaceAll("_", " ").toLowerCase() : "Sousubox member"}
          {user.stats?.trustScore != null ? ` · Trust score ${user.stats.trustScore}` : ""}
        </p>
      </div>
      {action && (
        <Button
          variant={action === "follow" ? "outline" : "dangerOutline"}
          size="sm"
          disabled={disabled}
          onClick={onAction}
          icon={action === "follow" ? UserPlus : UserCheck}
          aria-label={`${action === "follow" ? "Follow" : "Unfollow"} ${fullName}`}
        >
          {pending ? "Saving…" : action === "follow" ? "Follow" : "Unfollow"}
        </Button>
      )}
    </li>
  );
}

export function SocialScreen() {
  const { dbUserId, isLoaded } = useCurrentUser();
  const [tab, setTab] = useState<SocialTab>("suggestions");
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<SocialUser[]>([]);
  const [pagination, setPagination] = useState<SocialPagination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadUsers = useCallback(async (signal: AbortSignal) => {
    if (!dbUserId) return;
    setIsLoading(true);
    setError(null);
    try {
      if (tab === "suggestions") {
        setUsers(await getSuggestedUsers(dbUserId, signal));
        setPagination(null);
      } else if (tab === "followers") {
        const result = await getFollowers(dbUserId, page, signal);
        setUsers(result.users);
        setPagination(result.pagination ?? null);
      } else if (tab === "following") {
        const result = await getFollowing(dbUserId, page, signal);
        setUsers(result.users);
        setPagination(result.pagination ?? null);
      } else {
        setUsers(await getTrustCircle(dbUserId, signal));
        setPagination(null);
      }
    } catch (loadError) {
      if (signal.aborted) return;
      setError(loadError instanceof Error ? loadError.message : "Unable to load your community right now.");
    } finally {
      if (!signal.aborted) setIsLoading(false);
    }
  }, [dbUserId, page, tab]);

  useEffect(() => {
    if (!isLoaded || !dbUserId) {
      setIsLoading(false);
      return;
    }
    const controller = new AbortController();
    void loadUsers(controller.signal);
    return () => controller.abort();
  }, [dbUserId, isLoaded, loadUsers, reloadKey]);

  const changeTab = (nextTab: SocialTab) => {
    setTab(nextTab);
    setPage(1);
    setActionError(null);
    setNotice(null);
  };

  const handleRelationship = async (user: SocialUser, action: "follow" | "unfollow") => {
    if (!dbUserId || pendingUserId) return;
    setPendingUserId(user.id);
    setActionError(null);
    setNotice(null);
    try {
      if (action === "follow") await followUser(dbUserId, user.id);
      else await unfollowUser(dbUserId, user.id);
      setNotice(action === "follow" ? `You’re now following ${displayName(user)}.` : `You unfollowed ${displayName(user)}.`);
      setReloadKey((current) => current + 1);
    } catch (actionFailure) {
      setActionError(actionFailure instanceof ApiError || actionFailure instanceof Error ? actionFailure.message : "Your change could not be saved. Please try again.");
    } finally {
      setPendingUserId(null);
    }
  };

  const activeTab = TABS.find((item) => item.id === tab)!;
  const canPaginate = tab === "followers" || tab === "following";
  const totalPages = pagination?.pages ?? 0;
  const pageRange = pagination?.total ? `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, pagination.total)} of ${pagination.total}` : "0 people";

  return (
    <>
      <PageHeading eyebrow="Community" title="Your people" subtitle="Build trust with people in your savings circles." />
      {!isLoaded ? (
        <Card aria-busy="true"><Skeleton className="h-16 w-full" /></Card>
      ) : !dbUserId ? (
        <Card tone="warm"><p className="text-sm text-sb-ink-2">We couldn’t resolve your Sousubox account. Sign in again to view your community.</p></Card>
      ) : (
        <>
          <Card>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sb-tint text-sb-brand-700"><UsersRound className="size-5" /></span>
                <div>
                  <h2 className="text-[16px] font-semibold text-sb-ink">A community built on shared circles</h2>
                  <p className="mt-1 text-[14px] text-sb-ink-2">Suggestions come from people in your active pools. Follow and unfollow take effect once confirmed, so it may take a moment.</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Community lists">
                {TABS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    onClick={() => changeTab(item.id)}
                    className={`min-h-10 rounded-full border px-3 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-sb-brand-600 ${tab === item.id ? "border-sb-brand-600 bg-sb-brand-600 text-white" : "border-sb-line bg-sb-surface text-sb-ink-2 hover:bg-sb-surface-2"}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader icon={tab === "trust" ? ShieldCheck : UsersRound} title={activeTab.label} action={
              <button type="button" onClick={() => setReloadKey((current) => current + 1)} disabled={isLoading} className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-[13px] font-semibold text-sb-brand-700 hover:bg-sb-tint disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-sb-brand-600">
                <RefreshCw aria-hidden="true" className={`size-4 ${isLoading ? "animate-spin" : ""}`} /> Refresh
              </button>
            } />
            <p className="mt-1 text-[14px] text-sb-ink-2">{activeTab.description}</p>
            {actionError && <p role="alert" className="mt-4 rounded-xl border border-sb-danger/20 bg-sb-danger-tint px-4 py-3 text-[14px] text-sb-danger">{actionError}</p>}
            {notice && <p role="status" className="mt-4 rounded-xl border border-sb-brand-600/15 bg-sb-tint px-4 py-3 text-[14px] text-sb-brand-700">{notice}</p>}
            {isLoading ? (
              <ul aria-label={`Loading ${activeTab.label.toLowerCase()}`} aria-busy="true" className="mt-3 divide-y divide-sb-line">
                {[0, 1, 2].map((item) => <li key={item} className="flex items-center gap-3 py-4"><Skeleton className="size-11 rounded-full" /><Skeleton className="h-10 flex-1" /></li>)}
              </ul>
            ) : error ? (
              <div className="mt-4 rounded-xl border border-sb-danger/20 bg-sb-danger-tint p-4" role="alert">
                <p className="text-[14px] text-sb-danger">{error}</p>
                <Button className="mt-3" size="sm" variant="outline" onClick={() => setReloadKey((current) => current + 1)}>Try again</Button>
              </div>
            ) : users.length === 0 ? (
              <EmptyNote>{tab === "suggestions" ? "No suggestions yet. People from your active pools will appear here." : tab === "trust" ? "Your trust circle will appear when you and another person follow each other." : `No ${tab} to show yet.`}</EmptyNote>
            ) : (
              <ul className="mt-3">
                {users.map((user) => (
                  <PersonRow
                    key={user.id}
                    user={user}
                    action={tab === "suggestions" ? "follow" : tab === "following" ? "unfollow" : undefined}
                    pending={pendingUserId === user.id}
                    disabled={pendingUserId !== null}
                    onAction={() => void handleRelationship(user, tab === "following" ? "unfollow" : "follow")}
                  />
                ))}
              </ul>
            )}
            {canPaginate && !isLoading && !error && (
              <div className="mt-2 flex items-center justify-between border-t border-sb-line pt-3">
                <p className="text-[13px] text-sb-ink-3">{pageRange}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="Previous page"><ChevronLeft aria-hidden="true" /></Button>
                  <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)} aria-label="Next page"><ChevronRight aria-hidden="true" /></Button>
                </div>
              </div>
            )}
          </Card>
        </>
      )}
    </>
  );
}
