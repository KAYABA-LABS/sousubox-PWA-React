"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Gift, Share2, Sparkles, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, CardHeader, EmptyNote, InitialsAvatar, ProgressBar, Skeleton } from "@/components/ds";
import type { ReferralHistory, UserReferral, UserStats } from "@/lib/api";
import { humanizeEnum, initialsOf } from "@/lib/format";
import { isDevMode } from "@/lib/dev";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useProfileService } from "@/services/profileService";

/** Plain-language label for a 0–1000 reputation score. */
function reputationLabel(score: number) {
  if (score >= 800) return "Excellent";
  if (score >= 650) return "Good";
  if (score >= 500) return "Fair";
  return "Building";
}

/** One figure in the reputation stats grid. */
function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-sb-tile bg-sb-surface-2 px-3 py-2.5">
      <p className="text-[16px] font-bold text-sb-ink tabular">{value}</p>
      <p className="mt-0.5 text-[12px] text-sb-ink-2">{label}</p>
    </div>
  );
}

/** Reputation score from the trust engine, with the stats behind it. */
export function ReputationCard({ stats }: { stats: UserStats }) {
  const score = Math.round(stats.reputationScore ?? 0);
  return (
    <Card>
      <CardHeader icon={Sparkles} title="Reputation" boxedIcon />
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <p className="text-[34px] leading-none font-bold tracking-[-0.02em] text-sb-ink tabular">{score}</p>
        <p className="text-[14px] font-semibold text-sb-brand-600">
          {reputationLabel(score)} · {humanizeEnum(stats.reputationTier)}
        </p>
      </div>
      <ProgressBar value={score} max={1000} label="Reputation score out of 1000" className="mt-3" />
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Stat label="Reliability" value={`${Math.round(stats.reliabilityScore ?? 0)}%`} />
        <Stat label="Streak" value={`${stats.currentStreak} wks`} />
        <Stat label="Pools completed" value={stats.poolsCompleted} />
        <Stat label="Missed contributions" value={stats.missedContributions} />
      </div>
    </Card>
  );
}

/** Referral code sharing, using only the link issued by the backend. */
export function InviteCard({ referral }: { referral: UserReferral }) {
  const [copiedCode, setCopiedCode] = useState(false);

  const copyText = async (text: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(successMessage);
      return true;
    } catch {
      toast.error("Couldn't copy. You can still use the referral code shown here.");
      return false;
    }
  };

  const copyCode = async () => {
    if (await copyText(referral.referralCode, "Referral code copied")) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const shareInvite = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Join me on SousuBoxx",
          text: `Use my referral code ${referral.referralCode} to join me on SousuBoxx.`,
          url: referral.referralLink,
        });
        toast.success("Invite shared");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copyText(referral.referralLink, "Referral link copied");
  };

  return (
    <Card>
      <CardHeader icon={Gift} title="Invite friends" boxedIcon />
      <p className="mt-2 text-[14px] text-sb-ink-2">Share your invite link or give a friend your code.</p>
      <div className="mt-4 flex items-center justify-between gap-2 rounded-sb-tile border border-dashed border-sb-brand-600/40 bg-sb-surface-2 py-1.5 pr-1.5 pl-4">
        <span className="truncate font-mono text-[16px] font-bold tracking-wider text-sb-ink">{referral.referralCode}</span>
        <button
          type="button"
          onClick={copyCode}
          aria-label="Copy referral code"
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-sb-brand-600 hover:bg-sb-tint focus-visible:outline-2 focus-visible:outline-sb-brand-500"
        >
          {copiedCode ? <Check className="size-4" strokeWidth={2} /> : <Copy className="size-4" strokeWidth={1.75} />}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button icon={Share2} onClick={shareInvite} className="flex-1">Share invite</Button>
        <Button variant="outline" icon={Copy} onClick={() => copyText(referral.referralLink, "Referral link copied")} className="flex-1">
          Copy link
        </Button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Stat label="Friends referred" value={referral.referralCount} />
        <Stat label="Referral score" value={referral.referralReputationScore} />
      </div>
    </Card>
  );
}

function joinedDate(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function milestoneLabel(eventType: ReferralHistory["referrals"][number]["events"][number]["eventType"]) {
  switch (eventType) {
    case "SIGNUP": return "Joined with your code";
    case "KYC_COMPLETED": return "Identity verified";
  }
}

/** Referred users and earned milestones, loaded from the paginated backend history. */
export function ReferralHistoryPanel() {
  const { dbUserId, isLoaded } = useCurrentUser();
  const profileService = useProfileService();
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const requestKey = `${dbUserId}:${page}:${retryCount}`;
  const [response, setResponse] = useState<{ key: string; history?: ReferralHistory; error?: string } | null>(null);
  useEffect(() => {
    if (!isLoaded || (!dbUserId && !isDevMode())) return;
    let cancelled = false;
    profileService.getReferralHistory(dbUserId, page, 10).then((history) => {
      if (!cancelled) setResponse({ key: requestKey, history });
    }).catch(() => {
      if (!cancelled) setResponse({ key: requestKey, error: "We couldn't load referral history. Try again." });
    });
    return () => { cancelled = true; };
  }, [dbUserId, isLoaded, page, profileService, requestKey]);

  const history = response?.key === requestKey ? response.history ?? null : null;
  const error = response?.key === requestKey ? response.error : null;
  const isLoading = !response || response.key !== requestKey;

  const pageCount = history ? Math.max(1, Math.ceil(history.total / history.limit)) : 1;

  return (
    <Card>
      <CardHeader icon={Users} title="Referral history" boxedIcon />
      <p className="mt-1 text-[13px] text-sb-ink-2">People who joined with your code, and milestones recorded by SousuBoxx.</p>
      {isLoading ? (
        <div aria-busy="true" aria-label="Loading referral history" className="mt-4 space-y-3">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-14 w-full" />)}
        </div>
      ) : error ? (
        <div role="alert" className="mt-4 rounded-sb-tile bg-sb-danger-tint p-4 text-[14px] text-sb-danger">
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={() => setRetryCount((count) => count + 1)} className="mt-3">Try again</Button>
        </div>
      ) : !history || history.referrals.length === 0 ? (
        <EmptyNote>No one has joined with your referral code yet.</EmptyNote>
      ) : (
        <>
          <ul className="mt-3 divide-y divide-sb-line" aria-label="Referred people">
            {history.referrals.map((referral, index) => (
              <li key={`${referral.username}-${referral.joinedAt}-${index}`} className="flex min-w-0 items-start gap-3 py-3 first:pt-2">
                <InitialsAvatar initials={initialsOf(referral.username, "")} size="md" className="mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-[14px] font-semibold text-sb-ink">{referral.username}</p>
                    <Badge tone={referral.kycVerified ? "success" : "neutral"} dot>
                      {referral.kycVerified ? "Verified" : "Joined"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[12px] text-sb-ink-3">Joined {joinedDate(referral.joinedAt)}</p>
                  <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1" aria-label={`Milestones for ${referral.username}`}>
                    {referral.events.map((event, eventIndex) => (
                      <li key={`${event.eventType}-${event.createdAt}-${eventIndex}`} className="text-[12px] text-sb-ink-2">
                        {milestoneLabel(event.eventType)} · {event.points} points
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="shrink-0 text-[13px] font-semibold tabular text-sb-brand-700">{referral.pointsEarned} pts</p>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-sb-line pt-3">
            <p className="text-[13px] text-sb-ink-2">{history.total} {history.total === 1 ? "person" : "people"} · Page {history.page} of {pageCount}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={isLoading || history.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
              <Button variant="outline" size="sm" disabled={isLoading || history.page >= pageCount} onClick={() => setPage((current) => current + 1)}>Next</Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
