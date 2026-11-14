"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, LifeBuoy, Plus } from "lucide-react";
import { useDatabaseUserId } from "@/hooks/use-database-user-id";
import { useRefetchOnFocus } from "@/hooks/use-refetch";
import { useSupportService } from "@/services/supportService";
import { resolveGroupPoolError } from "@/lib/groupPoolErrors";
import { formatDateTime } from "@/lib/pool-format";
import { categoryLabel, supportNewTicketHref, supportTicketHref, TICKET_STATUS } from "@/lib/support";
import type { SupportTicket } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { GPCard, GPChip, GPPageHeader, GPPrimaryButton } from "@/components/group-pools/ui";

export default function SupportTicketsPage() {
  const router = useRouter();
  const { userId, ready } = useDatabaseUserId();
  const service = useSupportService();
  const [tickets, setTickets] = useState<SupportTicket[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    if (!ready) return;
    service.listTickets(userId).then(
      (list) => {
        setTickets(list);
        setError(null);
      },
      (err) => {
        setError(resolveGroupPoolError(err).message);
        setTickets((prev) => prev ?? []);
      }
    );
  }, [ready, service, userId]);

  useEffect(() => {
    reload();
  }, [reload]);
  useRefetchOnFocus(reload, ready);

  return (
    <main id="main-content" role="main" className="min-h-screen bg-[#FBF6EF] dark:bg-[#0C0F14] flex flex-col pb-24 font-sans">
      <GPPageHeader
        eyebrow="Help"
        title="Support"
        onBack={() => router.back()}
        right={
          <button
            onClick={() => router.push(supportNewTicketHref())}
            className="h-10 px-3 inline-flex items-center gap-1.5 rounded-full bg-[#0D4F3C] hover:bg-[#156B53] text-xs font-semibold text-white"
          >
            <Plus className="w-4 h-4" /> New ticket
          </button>
        }
      />

      <div className="flex-1 px-5 max-w-xl mx-auto w-full space-y-3">
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 text-xs p-3">
            {error}{" "}
            <button onClick={reload} className="font-bold underline">
              Try again
            </button>
          </p>
        )}

        {tickets === null ? (
          <>
            <Skeleton className="h-20 w-full rounded-[24px] bg-black/5 dark:bg-white/5" />
            <Skeleton className="h-20 w-full rounded-[24px] bg-black/5 dark:bg-white/5" />
          </>
        ) : tickets.length === 0 && !error ? (
          <GPCard className="flex flex-col items-center text-center py-12">
            <div className="w-16 h-16 rounded-full bg-[#0D4F3C]/10 dark:bg-[#156B53]/15 flex items-center justify-center mb-4 text-[#0D4F3C] dark:text-emerald-300">
              <LifeBuoy className="w-7 h-7" strokeWidth={1.75} />
            </div>
            <h2 className="text-base font-bold text-[#0C0F14] dark:text-white mb-1">No support tickets yet</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-[260px] leading-relaxed mb-5">
              Tell us what&apos;s wrong and our team will reply here.
            </p>
            <GPPrimaryButton className="max-w-[220px]" onClick={() => router.push(supportNewTicketHref())}>
              Open a ticket
            </GPPrimaryButton>
          </GPCard>
        ) : (
          <ul className="space-y-2">
            {tickets.map((ticket) => {
              const status = TICKET_STATUS[ticket.status] ?? { label: ticket.status, tone: "gray" as const };
              return (
                <li key={ticket.id}>
                  <button
                    onClick={() => router.push(supportTicketHref(ticket.id))}
                    className="w-full text-left bg-white dark:bg-[#151A1F] border border-black/[0.04] dark:border-white/10 rounded-[20px] p-4 flex items-center gap-3 hover:border-[#0D4F3C]/30 dark:hover:border-[#156B53]/30"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <GPChip tone={status.tone}>{status.label}</GPChip>
                        <span className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wider font-semibold truncate">
                          {categoryLabel(ticket.category)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#0C0F14] dark:text-white truncate">{ticket.subject}</p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        Last activity {formatDateTime(ticket.lastMessageAt)}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
