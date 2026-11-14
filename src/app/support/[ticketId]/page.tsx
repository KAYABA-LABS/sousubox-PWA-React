"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Lock, Send } from "lucide-react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { useDatabaseUserId } from "@/hooks/use-database-user-id";
import { useRefetchOnFocus, useVisiblePolling } from "@/hooks/use-refetch";
import { useSupportService } from "@/services/supportService";
import { resolveGroupPoolError } from "@/lib/groupPoolErrors";
import { formatDateTime } from "@/lib/pool-format";
import { cn } from "@/lib/utils";
import { categoryLabel, MESSAGE_MAX, supportNewTicketHref, TICKET_STATUS } from "@/lib/support";
import type { SupportTicketWithMessages } from "@/lib/api";
import {
  GPCard,
  GPChip,
  GPFullPageLoader,
  GPFullPageMessage,
  GPPageHeader,
  GPPrimaryButton,
  GPSecondaryButton,
} from "@/components/group-pools/ui";

type State = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; ticket: SupportTicketWithMessages };

export default function SupportTicketPage() {
  const router = useRouter();
  const ticketId = useParams().ticketId as string;
  const { userId, ready } = useDatabaseUserId();
  const service = useSupportService();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const reload = useCallback(() => {
    if (!ready) return;
    service.getTicket(userId, ticketId).then(
      (ticket) => setState({ kind: "ready", ticket }),
      (err) => setState((prev) => (prev.kind === "ready" ? prev : { kind: "error", message: resolveGroupPoolError(err).message }))
    );
  }, [ready, service, userId, ticketId]);

  useEffect(() => {
    reload();
  }, [reload]);
  useRefetchOnFocus(reload, ready);
  // While waiting on support, pick up their reply without a manual refresh.
  useVisiblePolling(reload, ready && state.kind === "ready" && state.ticket.status === "OPEN", 60_000);

  if (state.kind === "loading") return <GPFullPageLoader />;
  if (state.kind === "error") {
    return (
      <GPFullPageMessage
        title="Ticket not found"
        message={state.message}
        actionLabel="Back to support"
        onAction={() => router.push("/support")}
      />
    );
  }

  const { ticket } = state;
  const status = TICKET_STATUS[ticket.status] ?? { label: ticket.status, tone: "gray" as const, hint: "" };
  const closed = ticket.status === "CLOSED";

  const send = async () => {
    const message = reply.trim();
    if (!message) return;
    setSending(true);
    setReplyError(null);
    try {
      await service.reply(userId, ticket.id, message);
      setReply("");
      reload();
    } catch (err) {
      const error = resolveGroupPoolError(err);
      if (error.treatment === "inline") setReplyError(error.message);
      else toast.error(error.message);
      if (error.refetch) reload();
    }
    setSending(false);
  };

  return (
    <main id="main-content" role="main" className="min-h-screen bg-[#FBF6EF] dark:bg-[#0C0F14] flex flex-col pb-24 font-sans">
      <GPPageHeader
        eyebrow={categoryLabel(ticket.category)}
        title={ticket.subject}
        onBack={() => router.push("/support")}
        right={<GPChip tone={status.tone}>{status.label}</GPChip>}
      />

      <div className="flex-1 px-5 max-w-xl mx-auto w-full space-y-3">
        {status.hint && <p className="text-xs text-gray-500 dark:text-gray-400 px-1">{status.hint}</p>}

        <ol className="space-y-2" aria-label="Messages">
          {ticket.messages.map((message) => {
            const mine = message.senderRole === "USER";
            return (
              <li key={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-3",
                    mine
                      ? "bg-[#0D4F3C] text-white rounded-br-md"
                      : "bg-white dark:bg-[#151A1F] border border-black/[0.06] dark:border-white/10 text-[#0C0F14] dark:text-white rounded-bl-md"
                  )}
                >
                  <p className={cn("text-[10px] font-bold uppercase tracking-wide mb-1", mine ? "text-white/70" : "text-[#0D4F3C] dark:text-emerald-300")}>
                    {mine ? "You" : "SousuBoxx support"}
                  </p>
                  <p className="text-sm whitespace-pre-line break-words">{message.content}</p>
                  <p className={cn("text-[10px] mt-1.5", mine ? "text-white/60" : "text-gray-400")}>{formatDateTime(message.createdAt)}</p>
                </div>
              </li>
            );
          })}
        </ol>

        {closed ? (
          <GPCard className="space-y-3">
            <p className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
              <Lock className="w-4 h-4 shrink-0 mt-0.5" /> {TICKET_STATUS.CLOSED.hint}
            </p>
            <GPSecondaryButton onClick={() => router.push(supportNewTicketHref({ category: ticket.category, poolId: ticket.poolId ?? undefined }))}>
              Open a new ticket
            </GPSecondaryButton>
          </GPCard>
        ) : (
          <GPCard className="space-y-2">
            <label htmlFor="ticket-reply" className="block text-xs font-bold text-[#0C0F14] dark:text-white">
              {ticket.status === "RESOLVED" ? "Still need help? Reply to reopen" : "Reply"}
            </label>
            <Textarea
              id="ticket-reply"
              value={reply}
              maxLength={MESSAGE_MAX}
              onChange={(e) => {
                setReply(e.target.value);
                setReplyError(null);
              }}
              rows={3}
              className="rounded-xl bg-white dark:bg-[#0C0F14] border-black/10 dark:border-white/10 text-[#0C0F14] dark:text-white"
            />
            {replyError && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {replyError}
              </p>
            )}
            <GPPrimaryButton className="h-12" disabled={!reply.trim()} loading={sending} onClick={send}>
              <Send className="w-4 h-4" /> Send
            </GPPrimaryButton>
          </GPCard>
        )}
      </div>
    </main>
  );
}
