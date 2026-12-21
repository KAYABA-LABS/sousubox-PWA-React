"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AlertCircle, ArrowUpRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/use-current-user";
import { SupportPageHeader } from "@/components/support/SupportPageHeader";
import { supportService, SUPPORT_CATEGORIES, SUPPORT_MESSAGE_MAX, SUPPORT_SUBJECT_MAX, type SupportTicketCategory } from "@/services/supportService";
import { api, getApiUserId, type UserPoolMembership } from "@/lib/api";
import { groupPoolService } from "@/services/groupPoolService";
const CATEGORY_LABELS: Record<SupportTicketCategory, string> = {
  GENERAL: "General question",
  ACCOUNT: "Account",
  PAYMENT: "Payment",
  POOL: "Pool",
  KYC: "Identity verification",
  DISPUTE: "Pool dispute",
};

/** True when the value is one of the backend's ticket categories. */
function isCategory(value: string | null): value is SupportTicketCategory {
  return SUPPORT_CATEGORIES.some((category) => category === value);
}

export default function NewSupportTicketPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-sb-canvas" />}>
      <NewSupportTicketForm />
    </Suspense>
  );
}

/** New-ticket form; ?category= and ?poolId= prefill it (e.g. "Report a problem" on a pool). */
function NewSupportTicketForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { dbUserId, isLoaded } = useCurrentUser();
  const databaseUserId = getApiUserId(dbUserId);
  const [category, setCategory] = useState<SupportTicketCategory>(() => {
    const prefill = searchParams.get("category");
    return isCategory(prefill) ? prefill : "GENERAL";
  });
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [poolId, setPoolId] = useState(() => searchParams.get("poolId") ?? "");
  const [pools, setPools] = useState<Array<{ id: string; name: string; status: string }>>([]);
  const [poolsLoading, setPoolsLoading] = useState(false);
  const [poolsError, setPoolsError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!databaseUserId || category !== "DISPUTE") return;
    const controller = new AbortController();
    setPoolsLoading(true);
    setPoolsError(null);
    void Promise.all([api.getUserPools(databaseUserId), groupPoolService.getModeratedGroupPools(databaseUserId).catch(() => [])])
      .then(([membershipResponse, moderatedPools]) => {
        if (controller.signal.aborted) return;
        if (!membershipResponse.success || !membershipResponse.data) {
          throw new Error(membershipResponse.message || membershipResponse.error || "Could not load your pools.");
        }
        const poolOptions = new Map<string, { id: string; name: string; status: string }>();
        for (const membership of membershipResponse.data as UserPoolMembership[]) {
          if (membership.memberStatus !== "REMOVED") {
            poolOptions.set(membership.pool.id, {
              id: membership.pool.id,
              name: membership.pool.template.name,
              status: membership.pool.status,
            });
          }
        }
        for (const pool of moderatedPools) {
          if (!poolOptions.has(pool.id)) {
            poolOptions.set(pool.id, { id: pool.id, name: pool.name || "Group pool", status: pool.status });
          }
        }
        const eligiblePools = Array.from(poolOptions.values()).sort((left, right) => left.name.localeCompare(right.name));
        setPools(eligiblePools);
        setPoolId((current) => eligiblePools.some((pool) => pool.id === current) ? current : "");
      })
      .catch((loadError) => {
        if (!controller.signal.aborted) setPoolsError(loadError instanceof Error ? loadError.message : "Could not load your pools.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setPoolsLoading(false);
      });
    return () => controller.abort();
  }, [category, databaseUserId]);

  const subjectLength = subject.trim().length;
  const messageLength = message.trim().length;
  const trimmedSubject = subject.trim();
  const trimmedMessage = message.trim();
  const validationError = !trimmedSubject
    ? "Enter a subject for your request."
    : subjectLength > SUPPORT_SUBJECT_MAX
      ? `Subject must be ${SUPPORT_SUBJECT_MAX} characters or fewer.`
      : !trimmedMessage
        ? "Enter a message with details about your request."
        : messageLength > SUPPORT_MESSAGE_MAX
          ? `Message must be ${SUPPORT_MESSAGE_MAX} characters or fewer.`
          : category === "DISPUTE" && !poolId
            ? "Choose a pool for a dispute request."
            : null;
  const isValid = !validationError && !(category === "DISPUTE" && (poolsLoading || poolsError || pools.length === 0));

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (pending) return;
    if (validationError) {
      setError(validationError);
      return;
    }
    if (!databaseUserId) {
      setError("Your account ID is not available. Sign in again before sending a request.");
      return;
    }
    setPending(true);
    try {
      const ticket = await supportService.createTicket(databaseUserId, {
        category,
        subject: trimmedSubject,
        message: trimmedMessage,
        ...(category === "DISPUTE" ? { poolId } : {}),
      });
      router.push(`/support/${encodeURIComponent(ticket.id)}`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not create your support request.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6 lg:px-9 lg:py-8">
      <SupportPageHeader
        title="New support request"
        description="Tell us what you need help with. Your request will appear in your support inbox after it is submitted."
        backHref="/support"
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-6 rounded-sb-card border border-sb-line bg-sb-surface p-5 sm:p-7">
        <div className="space-y-2">
          <label htmlFor="support-category" className="text-sm font-semibold text-sb-ink">What is this about?</label>
          <select
            id="support-category"
            value={category}
            onChange={(event) => { setCategory(event.target.value as SupportTicketCategory); setError(null); }}
            disabled={pending}
            className="h-11 w-full rounded-md border border-input bg-sb-surface px-3 text-sm text-sb-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sb-brand-500 disabled:opacity-60"
          >
            {SUPPORT_CATEGORIES.map((value) => <option key={value} value={value}>{CATEGORY_LABELS[value]}</option>)}
          </select>
        </div>

        {category === "DISPUTE" && (
          <div className="space-y-2">
            <label htmlFor="support-pool" className="text-sm font-semibold text-sb-ink">Pool</label>
            {poolsLoading ? (
              <p role="status" className="flex items-center gap-2 text-sm text-sb-ink-2"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />Loading your pools…</p>
            ) : poolsError ? (
              <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{poolsError}</div>
            ) : pools.length === 0 ? (
              <p className="rounded-md border border-sb-line bg-sb-canvas p-3 text-sm leading-6 text-sb-ink-2">A dispute request needs a pool you belong to or moderate. No eligible pools were returned for your account.</p>
            ) : (
              <select
                id="support-pool"
                value={poolId}
                onChange={(event) => { setPoolId(event.target.value); setError(null); }}
                disabled={pending}
                required
                className="h-11 w-full rounded-md border border-input bg-sb-surface px-3 text-sm text-sb-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sb-brand-500 disabled:opacity-60"
              >
                <option value="">Choose a pool</option>
                {pools.map((pool) => <option key={pool.id} value={pool.id}>{pool.name} · {pool.status.toLowerCase()}</option>)}
              </select>
            )}
            <p className="text-xs leading-5 text-sb-ink-2">You can only open a dispute for a pool you belong to or moderate.</p>
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="support-subject" className="text-sm font-semibold text-sb-ink">Subject</label>
          <Input
            id="support-subject"
            value={subject}
            onChange={(event) => { setSubject(event.target.value); setError(null); }}
            maxLength={SUPPORT_SUBJECT_MAX + 1}
            required
            disabled={pending}
            aria-describedby="subject-count"
            placeholder="A short summary"
            className="h-11"
          />
          <p id="subject-count" className="text-right text-xs text-sb-ink-2">{subjectLength}/{SUPPORT_SUBJECT_MAX}</p>
        </div>

        <div className="space-y-2">
          <label htmlFor="support-message" className="text-sm font-semibold text-sb-ink">Message</label>
          <Textarea
            id="support-message"
            value={message}
            onChange={(event) => { setMessage(event.target.value); setError(null); }}
            maxLength={SUPPORT_MESSAGE_MAX + 1}
            required
            disabled={pending}
            rows={7}
            aria-describedby="message-count"
            placeholder="Include the details that will help us understand your request."
            className="min-h-40 resize-y"
          />
          <p id="message-count" className="text-right text-xs text-sb-ink-2">{messageLength}/{SUPPORT_MESSAGE_MAX}</p>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm leading-6 text-rose-800">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{error}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-sb-line pt-5 sm:flex-row sm:justify-end">
          <Button variant="outline" asChild disabled={pending}><Link href="/support">Cancel</Link></Button>
          <Button type="submit" disabled={!isLoaded || pending || !isValid}>
            {pending ? <><LoaderCircle aria-hidden="true" className="animate-spin" />Submitting…</> : <>Submit request<ArrowUpRight aria-hidden="true" /></>}
          </Button>
        </div>
      </form>
    </div>
  );
}
