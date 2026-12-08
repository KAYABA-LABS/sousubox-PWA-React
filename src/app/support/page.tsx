"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, LoaderCircle, MessageSquareText, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-current-user";
import { SupportPageHeader } from "@/components/support/SupportPageHeader";
import { supportService, type SupportTicket } from "@/services/supportService";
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

export default function SupportInboxPage() {
  const { dbUserId, isLoaded } = useCurrentUser();
  const databaseUserId = getApiUserId(dbUserId);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  const loadTickets = useCallback(async (signal: AbortSignal) => {
    if (!databaseUserId) {
      setError("Your account ID is not available. Sign in again to view support requests.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setTickets(await supportService.listTickets(databaseUserId, signal));
    } catch (requestError) {
      if (!signal.aborted) {
        setError(requestError instanceof Error ? requestError.message : "Could not load your support tickets.");
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [databaseUserId]);

  useEffect(() => {
    if (!isLoaded) return;
    const controller = new AbortController();
    void loadTickets(controller.signal);
    return () => controller.abort();
  }, [isLoaded, loadTickets, reload]);

  return (
    <main id="main-content" className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-9 lg:py-8">
      <SupportPageHeader
        title="Support inbox"
        description="Review your support requests and continue a conversation, or start a new request."
        action={
          <Button asChild className="w-full shrink-0 sm:w-auto">
            <Link href="/support/new"><Plus aria-hidden="true" /> New request</Link>
          </Button>
        }
      />

      {loading ? (
        <div role="status" aria-live="polite" className="flex min-h-48 items-center justify-center gap-3 rounded-sb-card border border-sb-line bg-sb-surface text-sm text-sb-ink-2">
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-sb-brand-600" />
          Loading support requests…
        </div>
      ) : error ? (
        <section role="alert" className="rounded-sb-card border border-rose-200 bg-sb-surface p-6">
          <h2 className="font-semibold text-sb-ink">Couldn’t load support requests</h2>
          <p className="mt-2 text-sm leading-6 text-sb-ink-2">{error}</p>
          <Button className="mt-4" variant="outline" onClick={() => setReload((current) => current + 1)}>
            <RefreshCw aria-hidden="true" /> Try again
          </Button>
        </section>
      ) : tickets.length === 0 ? (
        <section className="flex min-h-64 flex-col items-center justify-center rounded-sb-card border border-dashed border-sb-line bg-sb-surface px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-sb-tint text-sb-brand-700">
            <MessageSquareText aria-hidden="true" className="size-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-sb-ink">No support requests yet</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-sb-ink-2">When you contact support from here, your request and replies will appear in this inbox.</p>
          <Button asChild className="mt-5"><Link href="/support/new"><Plus aria-hidden="true" /> Start a request</Link></Button>
        </section>
      ) : (
        <section aria-label="Your support requests" className="space-y-3">
          {tickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/support/${encodeURIComponent(ticket.id)}`}
              className="group flex flex-col gap-4 rounded-sb-card border border-sb-line bg-sb-surface p-5 transition-colors hover:border-sb-brand-300 hover:bg-sb-surface/90 focus-visible:outline-2 focus-visible:outline-sb-brand-600 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${STATUS_STYLE[ticket.status] ?? STATUS_STYLE.CLOSED}`}>
                    {humanize(ticket.status)}
                  </span>
                  <span className="text-xs font-medium text-sb-ink-2">{humanize(ticket.category)}</span>
                </div>
                <h2 className="mt-3 truncate text-base font-semibold text-sb-ink group-hover:text-sb-brand-700">{ticket.subject}</h2>
                <p className="mt-1 text-sm text-sb-ink-2">Last updated {formatTimestamp(ticket.lastMessageAt)}</p>
              </div>
              <ArrowRight aria-hidden="true" className="hidden size-5 shrink-0 text-sb-ink-2 transition-transform group-hover:translate-x-1 sm:block" />
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}
