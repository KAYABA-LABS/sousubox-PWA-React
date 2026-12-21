/*
 * Extend the existing Pools experience with an explicit consent and join request
 * step after invite preview. Costs and rules stay visible before submission.
 */
"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useAuth } from "@/lib/session";
import { Ticket } from "lucide-react";
import { Badge, Button, Card, LinkButton } from "@/components/ds";
import { useCurrentUser } from "@/hooks/use-current-user";
import { ApiError, type GroupPoolJoinRequestStatus, type GroupPoolPreview } from "@/lib/api";
import { groupPoolService } from "@/services/groupPoolService";
import { formatGHS, humanizeEnum } from "@/lib/format";
import { depositHref } from "@/lib/safeRedirect";
import { isValidInviteCode, normalizeInviteCode } from "@/lib/inviteCode";
import { useDebtStatus } from "@/hooks/use-debt-status";
import { DebtJoinBlock } from "./DebtJoinBlock";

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

function PoolPreviewDetails({ pool, code, userId, onRequestSent }: { pool: GroupPoolPreview; code: string; userId: string; onRequestSent: () => void }) {
  const [currentRequest, setCurrentRequest] = useState(pool.myRequest);
  const request = currentRequest ? REQUEST_STATUS[currentRequest.status] : null;
  const [debtConsent, setDebtConsent] = useState(false);
  const [autoChargeChoice, setAutoChargeChoice] = useState<"" | "yes" | "no">("");
  const [acceptPayoutOrder, setAcceptPayoutOrder] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [needsFunds, setNeedsFunds] = useState(false);
  const debt = useDebtStatus(userId, Boolean(userId));
  const canRequest = !currentRequest || currentRequest.status === "CANCELLED" || currentRequest.status === "EXPIRED";
  const manualOrderRequired = pool.payoutOrderType === "MANUAL";

  const submitRequest = async () => {
    if (!debtConsent || autoChargeChoice === "" || (manualOrderRequired && !acceptPayoutOrder)) return;
    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitMessage(null);
    setNeedsFunds(false);
    try {
      const result = await groupPoolService.requestToJoinGroupPool(userId, {
        code,
        debtVisibilityConsent: true,
        autoChargeConsent: autoChargeChoice === "yes",
        ...(manualOrderRequired ? { acceptPayoutOrder: true } : {}),
      });
      setCurrentRequest({ id: result.id, status: result.status, createdAt: result.createdAt, expiresAt: result.expiresAt });
      setSubmitMessage(`Request sent. Current status: ${REQUEST_STATUS[result.status].label}.`);
      onRequestSent();
    } catch (cause) {
      const error = cause instanceof ApiError ? cause : null;
      if (error?.code === "INSUFFICIENT_FUNDS") setNeedsFunds(true);
      if (error?.code === "OUTSTANDING_DEBT" || error?.code === "OUTSTANDING_GROUP_DEBT") debt.reload();
      setSubmitError(error?.code === "INSUFFICIENT_FUNDS"
        ? `You need ${formatGHS(pool.joinAmount)} available in checking to request membership.`
        : error?.code === "REQUEST_ALREADY_OPEN" ? "You already have an open request for this pool. Refresh your requests to see its status."
          : error?.code === "REQUEST_REJECTED" ? "Your earlier request was declined. You can’t send a new request to this pool. Ask the moderator or look for another pool."
            : error?.code === "MODERATOR_OWN_POOL" ? "You moderate this pool and cannot join your own pool."
              : error?.message || "We could not send your request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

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

      {request && currentRequest && (
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-sb-line pt-4">
          <span className="text-[14px] text-sb-ink-2">Your request:</span>
          <Badge tone={request.tone}>{request.label}</Badge>
        </div>
      )}

      {canRequest && debt.inDebt ? (
        <DebtJoinBlock total={debt.total} className="mt-5" />
      ) : canRequest ? (
        <div className="mt-5 border-t border-sb-line pt-4">
          <h4 className="text-[15px] font-semibold text-sb-ink">Request to join</h4>
          <p className="mt-1 text-[13px] leading-relaxed text-sb-ink-2">Sending a request does not charge you. If approved, the pool charges {formatGHS(pool.joinAmount)} from available checking balance when you are seated.</p>
          <label className="mt-4 flex items-start gap-3 text-[13px] leading-relaxed text-sb-ink">
            <input type="checkbox" checked={debtConsent} onChange={(event) => setDebtConsent(event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-sb-brand-600" />
            <span>I understand that if I default, my name, profile photo, amount owed, missed days and repayments may be visible to pool members as described above. I consent to this disclosure.</span>
          </label>
          <fieldset className="mt-4">
            <legend className="text-[13px] font-semibold text-sb-ink">If approval happens before my funds are ready, may the app automatically charge the joining amount once my available balance is sufficient?</legend>
            <div className="mt-2 flex flex-wrap gap-3 text-[13px] text-sb-ink">
              <label className="flex items-center gap-2"><input type="radio" name="group-pool-auto-charge" value="yes" checked={autoChargeChoice === "yes"} onChange={() => setAutoChargeChoice("yes")} className="size-4 accent-sb-brand-600" />Yes, charge automatically</label>
              <label className="flex items-center gap-2"><input type="radio" name="group-pool-auto-charge" value="no" checked={autoChargeChoice === "no"} onChange={() => setAutoChargeChoice("no")} className="size-4 accent-sb-brand-600" />No, I will complete joining myself</label>
            </div>
          </fieldset>
          {manualOrderRequired && (
            <label className="mt-4 flex items-start gap-3 text-[13px] leading-relaxed text-sb-ink">
              <input type="checkbox" checked={acceptPayoutOrder} onChange={(event) => setAcceptPayoutOrder(event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-sb-brand-600" />
              <span>I have reviewed and accept the current manual payout order shown above.</span>
            </label>
          )}
          {submitError && <p className="mt-3 text-[13px] text-sb-danger" role="alert">{submitError}</p>}
          {needsFunds && (
            <LinkButton href={depositHref(pool.joinAmount, `/pools?invite=${encodeURIComponent(code)}`)} variant="primary" size="md" className="mt-3 w-full sm:w-auto">
              Add {formatGHS(pool.joinAmount)} and come back
            </LinkButton>
          )}
          {submitMessage && <p className="mt-3 text-[13px] text-sb-brand-700" role="status">{submitMessage}</p>}
          <Button size="md" className="mt-4 w-full sm:w-auto" onClick={() => void submitRequest()} disabled={!debtConsent || autoChargeChoice === "" || (manualOrderRequired && !acceptPayoutOrder) || isSubmitting || pool.spotsRemaining <= 0}>
            {isSubmitting ? "Sending request…" : "Send join request"}
          </Button>
          {pool.spotsRemaining <= 0 && <p className="mt-2 text-[13px] text-sb-ink-2">This pool has no open places, so a request cannot currently be sent.</p>}
        </div>
      ) : (
        <p className="mt-5 border-t border-sb-line pt-4 text-[13px] leading-relaxed text-sb-ink-2">This pool already has a {request?.label.toLowerCase() ?? "handled"} request. Review its status in Group pool activity below.</p>
      )}
    </div>
  );
}

/** Invite-code preview followed by an explicit, consent-based join request. */
export function GroupPoolInvitePreview({
  onRequestSubmitted,
  initialCode = null,
}: {
  onRequestSubmitted: () => void;
  /** From an invite link (/pools?invite=CODE): opens the lookup and, when the code is valid, previews it straight away. */
  initialCode?: string | null;
}) {
  const { userId, isLoaded: authLoaded } = useAuth();
  const { dbUserId, isLoaded: userLoaded } = useCurrentUser();
  const linkedCode = initialCode === null ? null : normalizeInviteCode(initialCode).slice(0, 8);
  const [open, setOpen] = useState(linkedCode !== null);
  const [code, setCode] = useState(linkedCode ?? "");
  const autoPreviewed = useRef(false);
  const [pool, setPool] = useState<GroupPoolPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const hasAccountIdentity = authLoaded && userLoaded && Boolean(userId && dbUserId);

  const refreshGroupPreview = useCallback(async () => {
    setRefreshKey((key) => key + 1);
    onRequestSubmitted();
    if (!dbUserId || !code) return;
    try {
      setPool(await groupPoolService.previewGroupPool(dbUserId, code));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn't refresh this invite.");
    }
  }, [code, dbUserId, onRequestSubmitted]);

  const lookUp = useCallback(async (lookupCode: string) => {
    if (!dbUserId) return;
    setIsLoading(true);
    setError(null);
    setPool(null);
    try {
      setPool(await groupPoolService.previewGroupPool(dbUserId, lookupCode));
    } catch (cause) {
      setError(cause instanceof ApiError && cause.code === "CODE_NOT_FOUND"
        ? "No open pool matches that code. Check it with the person who invited you."
        : "We couldn't load this invite. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }, [dbUserId]);

  // Invite links preview the code once the account is ready.
  useEffect(() => {
    if (autoPreviewed.current || !linkedCode || !isValidInviteCode(linkedCode) || !hasAccountIdentity) return;
    autoPreviewed.current = true;
    void lookUp(linkedCode);
  }, [hasAccountIdentity, linkedCode, lookUp]);

  const previewInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;
    if (!hasAccountIdentity || !dbUserId) {
      setError("Sign in and finish linking your account before looking up an invite.");
      return;
    }
    if (code.length !== 8) {
      setPool(null);
      setError("Enter the full 8-character invite code.");
      return;
    }
    await lookUp(code);
  };

  return (
    <section aria-label="Pool invite" className="contents">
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
        <Card id="group-pool-invite-preview" className="sm:col-span-2">
          <h2 id="invite-preview-title" className="text-[18px] font-semibold text-sb-ink">Preview a pool invite</h2>
          <p className="mt-1 max-w-[65ch] text-[14px] leading-relaxed text-sb-ink-2">
            Enter the 8-character code you received to review the pool&apos;s contribution, payout and rules before requesting membership.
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
          {pool && <PoolPreviewDetails key={`${pool.id}-${pool.myRequest?.id ?? "new"}-${pool.myRequest?.status ?? "none"}-${refreshKey}`} pool={pool} code={code} userId={dbUserId || ""} onRequestSent={() => { void refreshGroupPreview(); }} />}
        </Card>
      )}
    </section>
  );
}
