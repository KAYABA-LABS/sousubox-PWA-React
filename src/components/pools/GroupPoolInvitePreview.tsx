/*
 * Direction: extend the existing Pools experience, not a new visual system. Keep
 * invite lookup low-friction and read-only; put costs, payout terms, rules, and
 * default visibility before any future consent or membership step. Use existing
 * Sousubox tokens and components; keep the disclosure responsive and scannable.
 */

"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useAuth } from "@clerk/nextjs";
import { Ticket } from "lucide-react";
import { Badge, Button, Card } from "@/components/ds";
import { useCurrentUser } from "@/hooks/use-current-user";
import { ApiError, type GroupPoolJoinRequestStatus, type GroupPoolPreview } from "@/lib/api";
import { formatGHS, humanizeEnum } from "@/lib/format";
import { groupPoolService } from "@/services/groupPoolService";

const REQUEST_STATUS: Record<GroupPoolJoinRequestStatus, { label: string; tone: "success" | "warning" | "neutral" | "danger" }> = {
  PENDING: { label: "Pending review", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  AWAITING_FUNDS: { label: "Waiting for funds", tone: "warning" },
  JOINED: { label: "Joined", tone: "success" },
  REJECTED: { label: "Declined", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  EXPIRED: { label: "Expired", tone: "neutral" },
};

function PreviewTerm({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[13px] text-sb-ink-2">{label}</dt>
      <dd className="mt-1 text-[15px] font-semibold text-sb-ink">{children}</dd>
    </div>
  );
}

function PoolPreviewDetails({ pool }: { pool: GroupPoolPreview }) {
  const request = pool.myRequest ? REQUEST_STATUS[pool.myRequest.status] : null;

  return (
    <div className="mt-6 border-t border-sb-line pt-5" aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-sb-brand-600">INVITE PREVIEW</p>
          <h3 className="mt-1 text-[20px] font-semibold text-sb-ink">{pool.name || "Savings pool"}</h3>
          {pool.description && <p className="mt-2 max-w-[65ch] text-[14px] leading-relaxed text-sb-ink-2">{pool.description}</p>}
          {pool.moderator && (
            <p className="mt-2 text-[13px] text-sb-ink-2">
              Hosted by {pool.moderator.firstName || pool.moderator.lastName
                ? `${pool.moderator.firstName} ${pool.moderator.lastName}`.trim()
                : `@${pool.moderator.username}`}
              {pool.moderator.stats?.reputationTier ? ` · ${humanizeEnum(pool.moderator.stats.reputationTier)} moderator` : ""}
            </p>
          )}
        </div>
        <Badge tone={pool.status === "FORMING" ? "info" : "neutral"} dot>
          {humanizeEnum(pool.status)}
        </Badge>
      </div>

      <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
        <PreviewTerm label="Contribution · daily">{formatGHS(pool.contributionAmount)}</PreviewTerm>
        <PreviewTerm label={`Payout · ${pool.payoutFrequencyLabel.toLowerCase()} · after fee`}>{formatGHS(pool.payoutAmount)}</PreviewTerm>
        <PreviewTerm label="Gross payout before fee">{formatGHS(pool.grossPayoutAmount)}</PreviewTerm>
        <PreviewTerm label="Members">{pool.currentMemberCount} of {pool.maxMembers}</PreviewTerm>
        <PreviewTerm label="Joining fee">{formatGHS(pool.joiningFee)}</PreviewTerm>
        <PreviewTerm label="Security reserve">{formatGHS(pool.securityReserve)}</PreviewTerm>
        <PreviewTerm label="Total due to join">{formatGHS(pool.joinAmount)}</PreviewTerm>
        <PreviewTerm label="Moderator bond coverage">{Math.round(pool.bond.coveragePercent)}% of pool value</PreviewTerm>
        <PreviewTerm label={`Late contribution penalty · ${Math.round(pool.latePenaltyRate * 100)}%`}>When a contribution is late</PreviewTerm>
        <PreviewTerm label="Contribution lifelines">{pool.contributionLifelines}</PreviewTerm>
        <PreviewTerm label="Payout order">{humanizeEnum(pool.payoutOrderType)}</PreviewTerm>
        <PreviewTerm label="Pool length">{pool.totalCycles} payout cycles</PreviewTerm>
        <PreviewTerm label="Open places">{Math.max(0, pool.spotsRemaining)}</PreviewTerm>
      </dl>
      <p className="mt-4 text-[12px] leading-relaxed text-sb-ink-2">
        Contributions are made daily. Payouts happen {pool.payoutFrequencyLabel.toLowerCase()}.
      </p>
      {pool.payoutOrderType === "MANUAL" && pool.manualOrder.length > 0 && (
        <div className="mt-5 border-t border-sb-line pt-4">
          <h4 className="text-[14px] font-semibold text-sb-ink">Payout order so far</h4>
          <ol className="mt-2 grid gap-2 text-[14px] text-sb-ink-2">
            {pool.manualOrder.map(({ position, user }) => (
              <li key={`${position}-${user.username}`} className="flex gap-3">
                <span className="w-5 shrink-0 font-semibold text-sb-ink">{position}.</span>
                <span>{`${user.firstName} ${user.lastName}`.trim() || `@${user.username}`}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {pool.rulesText && (
        <div className="mt-5 border-t border-sb-line pt-4">
          <h4 className="text-[14px] font-semibold text-sb-ink">Pool rules</h4>
          <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-sb-ink-2">{pool.rulesText}</p>
        </div>
      )}

      <div className="mt-5 rounded-xl bg-sb-amber-tint p-4">
        <h4 className="text-[14px] font-semibold text-sb-ink">What other members can see</h4>
        <p className="mt-1 text-[13px] leading-relaxed text-sb-ink-2">{pool.debtVisibilityNotice}</p>
      </div>

      {request && pool.myRequest && (
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-sb-line pt-4">
          <span className="text-[14px] text-sb-ink-2">Your request:</span>
          <Badge tone={request.tone}>{request.label}</Badge>
        </div>
      )}

      <p className="mt-5 border-t border-sb-line pt-4 text-[13px] leading-relaxed text-sb-ink-2">
        Preview only. Join requests and other pool actions are unavailable here until account security is confirmed.
      </p>
    </div>
  );
}

/** Read-only invite lookup. Join and financial actions remain deliberately absent. */
export function GroupPoolInvitePreview() {
  const { userId, isLoaded: authLoaded } = useAuth();
  const { dbUserId, isLoaded: userLoaded } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [pool, setPool] = useState<GroupPoolPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const hasAccountIdentity = authLoaded && userLoaded && Boolean(
    (userId && dbUserId) || process.env.NEXT_PUBLIC_DEV_BYPASS === "true",
  );

  const previewInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;
    if (!hasAccountIdentity || (!dbUserId && process.env.NEXT_PUBLIC_DEV_BYPASS !== "true")) {
      setError("Sign in and finish linking your account before looking up an invite.");
      return;
    }
    if (code.length !== 8) {
      setPool(null);
      setError("Enter the full 8-character invite code.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setPool(null);
    try {
      setPool(await groupPoolService.previewGroupPool(dbUserId || "", code));
    } catch (cause) {
      setError(cause instanceof ApiError && cause.code === "CODE_NOT_FOUND"
        ? "No open pool matches that code. Check it with the person who invited you."
        : "We couldn't load this invite. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section aria-labelledby="invite-preview-title">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="md"
          icon={Ticket}
          aria-expanded={open}
          aria-controls="group-pool-invite-preview"
          onClick={() => setOpen((shown) => !shown)}
        >
          {open ? "Close invite lookup" : "Use an invite code"}
        </Button>
      </div>

      {open && (
        <Card id="group-pool-invite-preview" className="mt-4">
          <h2 id="invite-preview-title" className="text-[18px] font-semibold text-sb-ink">Preview a pool invite</h2>
          <p className="mt-1 max-w-[65ch] text-[14px] leading-relaxed text-sb-ink-2">
            Enter the 8-character code you received to review the pool&apos;s contribution, payout and rules. This won&apos;t send a join request.
          </p>

          <form className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center" onSubmit={previewInvite}>
            <div className="min-w-0 flex-1">
              <label htmlFor="group-pool-invite-code" className="mb-1.5 block text-[13px] font-semibold text-sb-ink">
                Invite code
              </label>
              <input
                ref={inputRef}
                id="group-pool-invite-code"
                name="inviteCode"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={8}
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8));
                  setPool(null);
                  setError(null);
                }}
                aria-invalid={Boolean(error && code.length !== 8)}
                aria-describedby="group-pool-invite-help"
                className="h-11 w-full rounded-xl border border-sb-line-strong bg-sb-surface px-3 text-[15px] font-semibold tracking-[0.12em] text-sb-ink outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-sb-ink-3 focus-visible:border-sb-brand-600 focus-visible:ring-2 focus-visible:ring-sb-brand-600/20"
                placeholder="e.g. ABCD2345"
              />
              <p id="group-pool-invite-help" className="mt-1.5 text-[12px] text-sb-ink-2">
                {authLoaded && userLoaded && !hasAccountIdentity
                  ? "Sign in and link your account to preview an invite."
                  : process.env.NEXT_PUBLIC_DEV_BYPASS === "true" && !dbUserId
                    ? "Using the configured local development account."
                    : "Invite codes contain 8 letters or numbers."}
              </p>
            </div>
            <Button type="submit" size="md" disabled={code.length !== 8 || isLoading} className="w-full sm:w-auto">
              {isLoading ? "Loading preview…" : "Preview invite"}
            </Button>
          </form>

          {!authLoaded || !userLoaded ? (
            <p className="mt-4 text-[13px] text-sb-ink-2" role="status">Checking your account…</p>
          ) : null}
          {isLoading && <p className="mt-4 text-[13px] text-sb-ink-2" role="status">Looking up this invite…</p>}
          {error && <p className="mt-4 text-[13px] text-sb-danger" role="alert">{error}</p>}
          {pool && <PoolPreviewDetails pool={pool} />}
        </Card>
      )}
    </section>
  );
}
