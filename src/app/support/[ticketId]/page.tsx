"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertCircle, LoaderCircle, RefreshCw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/use-current-user";
import { SupportPageHeader } from "@/components/support/SupportPageHeader";
import { supportService, SUPPORT_MESSAGE_MAX, type SupportTicket } from "@/services/supportService";
import { getApiUserId } from "@/lib/api";

const STATUS_STYLE: Record<string, string> = {
  OPEN: "border-sb-tint-2 bg-sb-tint text-sb-brand-800",
  AWAITING_USER: "border-sb-amber-tint bg-sb-amber-tint text-sb-amber",
  RESOLVED: "border-sb-line bg-sb-surface-2 text-sb-ink-2",
  CLOSED: "border-sb-line bg-sb-surface-2 text-sb-ink-2",
};

function formatTimestamp(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function humanize(value: string) {
  return value.toLowerCase().replaceAll("_", " ").replace(/^./, (character) => character.toUpperCase());
}

export default function SupportTicketPage() {
  const params = useParams<{ ticketId: string }>();
  const ticketId = Array.isArray(params.ticketId) ? params.ticketId[0] : params.ticketId;
  const { dbUserId, isLoaded } = useCurrentUser();
  const databaseUserId = getApiUserId(dbUserId);
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [reload, setReload] = useState(0);

  const loadTicket = useCallback(async (signal: AbortSignal) => {
    if (!databaseUserId || !ticketId) {
      setError("Your account ID is not available. Sign in again to view this support request.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setTicket(await supportService.getTicket(databaseUserId, ticketId, signal));
    } catch (requestError) {
      if (!signal.aborted) setError(requestError instanceof Error ? requestError.message : "Could not load this support request.");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [databaseUserId, ticketId]);

  useEffect(() => {
    if (!isLoaded) return;
    const controller = new AbortController();
    void loadTicket(controller.signal);
    return () => controller.abort();
  }, [isLoaded, loadTicket, reload]);

  const trimmedMessage = message.trim();
  const messageLength = trimmedMessage.length;
  const canReply = ticket?.status !== "CLOSED";

  async function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setSendError(null);
    if (!trimmedMessage) {
      setSendError("Enter a message before sending.");
      return;
    }
    if (messageLength > SUPPORT_MESSAGE_MAX) {
      setSendError(`Message must be ${SUPPORT_MESSAGE_MAX} characters or fewer.`);
      return;
    }
    if (!databaseUserId || !ticketId) {
      setSendError("Your account ID is not available. Sign in again before sending a reply.");
      return;
    }
    if (!canReply) {
      setSendError("This ticket is closed. Open a new support request to continue.");
      return;
    }

    setPending(true);
    try {
      const postedMessage = await supportService.sendMessage(databaseUserId, ticketId, trimmedMessage);
      if (ticket) setTicket({ ...ticket, messages: [...(ticket.messages ?? []), postedMessage], status: "OPEN", lastMessageAt: postedMessage.createdAt });
      setMessage("");
    } catch (requestError) {
      setSendError(requestError instanceof Error ? requestError.message : "Could not send your reply.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main id="main-content" className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-9 lg:py-8">
      <SupportPageHeader
        title={ticket?.subject ?? "Support request"}
        description="View the request and messages sent between you and support."
        backHref="/support"
      />

      {loading ? (
        <div role="status" aria-live="polite" className="flex min-h-48 items-center justify-center gap-3 rounded-sb-card border border-sb-line bg-sb-surface text-sm text-sb-ink-2">
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-sb-brand-600" />
          Loading conversation…
        </div>
      ) : error ? (
        <section role="alert" className="rounded-sb-card border border-rose-200 bg-sb-surface p-6">
          <h2 className="font-semibold text-sb-ink">Couldn’t open this support request</h2>
          <p className="mt-2 text-sm leading-6 text-sb-ink-2">{error}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => setReload((current) => current + 1)}><RefreshCw aria-hidden="true" /> Try again</Button>
            <Button variant="ghost" asChild><Link href="/support">Back to inbox</Link></Button>
          </div>
        </section>
      ) : ticket ? (
        <>
          <section className="flex flex-col gap-3 rounded-sb-card border border-sb-line bg-sb-surface p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${STATUS_STYLE[ticket.status] ?? STATUS_STYLE.CLOSED}`}>
                {humanize(ticket.status)}
              </span>
              <span className="text-sm font-medium text-sb-ink-2">{humanize(ticket.category)}</span>
            </div>
            <p className="text-sm text-sb-ink-2">Created {formatTimestamp(ticket.createdAt)}</p>
          </section>

          <section aria-label="Conversation" className="space-y-4">
            {ticket.messages?.length ? ticket.messages.map((item) => (
              <article key={item.id} className={`flex ${item.senderRole === "USER" ? "justify-end" : "justify-start"}`}>
                <div className={`w-full max-w-2xl rounded-sb-card border p-4 sm:p-5 ${item.senderRole === "USER" ? "border-sb-brand-200 bg-sb-tint/50" : "border-sb-line bg-sb-surface"}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-sb-ink">{item.senderRole === "USER" ? "You" : "Support"}</h2>
                    <time dateTime={item.createdAt} className="text-xs text-sb-ink-2">{formatTimestamp(item.createdAt)}</time>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-sb-ink">{item.content}</p>
                </div>
              </article>
            )) : (
              <div className="rounded-sb-card border border-sb-line bg-sb-surface p-5 text-sm text-sb-ink-2">No messages were returned for this request.</div>
            )}
          </section>

          {canReply ? (
            <form onSubmit={handleSend} noValidate className="space-y-4 rounded-sb-card border border-sb-line bg-sb-surface p-5 sm:p-6">
              <div>
                <label htmlFor="support-reply" className="text-sm font-semibold text-sb-ink">Reply to this request</label>
                <p className="mt-1 text-sm text-sb-ink-2">Replies are added to this ticket’s conversation.</p>
              </div>
              <Textarea
                id="support-reply"
                value={message}
                onChange={(event) => { setMessage(event.target.value); setSendError(null); }}
                maxLength={SUPPORT_MESSAGE_MAX + 1}
                rows={5}
                required
                disabled={pending}
                aria-describedby="reply-count"
                placeholder="Write your reply…"
                className="min-h-32 resize-y"
              />
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p id="reply-count" className="text-xs text-sb-ink-2">{messageLength}/{SUPPORT_MESSAGE_MAX}</p>
                <Button type="submit" disabled={pending || !isLoaded || !trimmedMessage || messageLength > SUPPORT_MESSAGE_MAX}>
                  {pending ? <><LoaderCircle aria-hidden="true" className="animate-spin" />Sending…</> : <>Send reply<Send aria-hidden="true" /></>}
                </Button>
              </div>
              {sendError && <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm leading-6 text-rose-800"><AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{sendError}</div>}
            </form>
          ) : (
            <section className="rounded-sb-card border border-sb-line bg-sb-surface p-5">
              <h2 className="font-semibold text-sb-ink">This ticket is closed</h2>
              <p className="mt-2 text-sm leading-6 text-sb-ink-2">A reply can’t be added to a closed ticket. Start a new support request if you still need help.</p>
              <Button asChild className="mt-4"><Link href="/support/new">Open a new request</Link></Button>
            </section>
          )}
        </>
      ) : null}
    </main>
  );
}
