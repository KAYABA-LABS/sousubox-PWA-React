"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { useDatabaseUserId } from "@/hooks/use-database-user-id";
import { useSupportService } from "@/services/supportService";
import { useGroupPoolService } from "@/services/groupPoolService";
import { api, type SupportTicketCategory } from "@/lib/api";
import { groupPoolsEnabled } from "@/lib/featureFlags";
import { resolveGroupPoolError } from "@/lib/groupPoolErrors";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import {
  categoryNeedsPool,
  categoryOffersPool,
  isSupportCategory,
  MESSAGE_MAX,
  SUBJECT_MAX,
  SUPPORT_CATEGORIES,
  supportTicketHref,
} from "@/lib/support";
import { ConfigErrorsList } from "@/components/group-pools/PoolConfigFields";
import { GPCard, GPFullPageLoader, GPPageHeader, GPPrimaryButton } from "@/components/group-pools/ui";

interface PoolOption {
  id: string;
  name: string;
}

const inputClass =
  "w-full h-12 px-4 bg-white dark:bg-[#0C0F14] border border-black/10 dark:border-white/10 rounded-xl text-sm text-[#0C0F14] dark:text-white placeholder:text-gray-400 focus:outline-none focus:border-[#0D4F3C] dark:focus:border-[#156B53]";

export default function NewSupportTicketPage() {
  return (
    <Suspense fallback={<GPFullPageLoader />}>
      <NewSupportTicket />
    </Suspense>
  );
}

/** Pools the user can raise a ticket about: ones they belong to (not removed) or moderate. */
function usePoolOptions(userId: string, ready: boolean) {
  const groupService = useGroupPoolService();
  const [pools, setPools] = useState<PoolOption[] | null>(null);
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    Promise.all([
      api.getUserPools(userId).then((r) => (r.success ? r.data ?? [] : []), () => []),
      groupPoolsEnabled ? groupService.getModeratedPools(userId).catch(() => []) : Promise.resolve([]),
    ]).then(([memberships, moderated]) => {
      if (cancelled) return;
      const byId = new Map<string, PoolOption>();
      for (const m of memberships) {
        if (m.memberStatus !== "REMOVED") byId.set(m.pool.id, { id: m.pool.id, name: m.pool.template?.name || "Pool" });
      }
      for (const p of moderated) byId.set(p.id, { id: p.id, name: p.name });
      setPools([...byId.values()]);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, userId, groupService]);
  return pools;
}

function NewSupportTicket() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { userId, ready } = useDatabaseUserId();
  const service = useSupportService();
  const pools = usePoolOptions(userId, ready);

  const categoryParam = searchParams.get("category");
  const [category, setCategory] = useState<SupportTicketCategory>(isSupportCategory(categoryParam) ? categoryParam : "GENERAL");
  const [poolId, setPoolId] = useState(searchParams.get("poolId") ?? "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [sending, setSending] = useState(false);

  const showPools = categoryOffersPool(category);
  const needsPool = categoryNeedsPool(category);
  const poolOptions = pools ?? [];
  // A prefilled pool that isn't in the list yet (still loading) still shows as an option.
  const options = poolId && !poolOptions.some((p) => p.id === poolId) ? [{ id: poolId, name: "This pool" }, ...poolOptions] : poolOptions;

  const problems = [
    !subject.trim() && "Add a subject.",
    !message.trim() && "Describe the problem.",
    needsPool && !poolId && "Choose the pool this dispute is about.",
  ].filter(Boolean) as string[];

  const submit = async () => {
    if (problems.length > 0) {
      setErrors(problems);
      return;
    }
    setSending(true);
    setErrors([]);
    try {
      const ticket = await service.createTicket(userId, {
        category,
        subject: subject.trim(),
        message: message.trim(),
        ...(showPools && poolId ? { poolId } : {}),
      });
      track("support_ticket_created", { category });
      toast.success("Ticket sent. Our team will reply here.");
      router.replace(supportTicketHref(ticket.id));
      return;
    } catch (err) {
      const error = resolveGroupPoolError(err);
      if (error.code === "POOL_NOT_FOUND") {
        setErrors(["You can only report a problem with a pool you belong to or moderate."]);
      } else if (error.treatment === "inline") {
        setErrors(error.details?.length ? error.details : [error.message]);
      } else {
        toast.error(error.message);
      }
    }
    setSending(false);
  };

  return (
    <main id="main-content" role="main" className="min-h-screen bg-[#FBF6EF] dark:bg-[#0C0F14] flex flex-col pb-24 font-sans">
      <GPPageHeader eyebrow="Support" title="New ticket" onBack={() => router.back()} />
      <div className="flex-1 px-5 max-w-xl mx-auto w-full space-y-4">
        <ConfigErrorsList messages={errors} />

        <GPCard className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="block text-xs font-bold text-[#0C0F14] dark:text-white mb-1.5">What&apos;s it about?</legend>
            {SUPPORT_CATEGORIES.map((option) => (
              <label
                key={option.value}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3 cursor-pointer",
                  category === option.value
                    ? "border-[#0D4F3C] bg-[#0D4F3C]/5 dark:border-[#156B53] dark:bg-[#156B53]/10"
                    : "border-black/10 dark:border-white/10"
                )}
              >
                <input
                  type="radio"
                  name="category"
                  value={option.value}
                  checked={category === option.value}
                  onChange={() => setCategory(option.value)}
                  className="mt-1 accent-[#0D4F3C]"
                />
                <span>
                  <span className="block text-sm font-semibold text-[#0C0F14] dark:text-white">{option.label}</span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">{option.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>

          {showPools && (
            <div className="space-y-1.5">
              <label htmlFor="ticket-pool" className="block text-xs font-bold text-[#0C0F14] dark:text-white">
                Pool{needsPool ? "" : " (optional)"}
              </label>
              <select
                id="ticket-pool"
                value={poolId}
                onChange={(e) => setPoolId(e.target.value)}
                disabled={pools === null && !poolId}
                className={inputClass}
              >
                <option value="">{pools === null ? "Loading your pools…" : "Choose a pool"}</option>
                {options.map((pool) => (
                  <option key={pool.id} value={pool.id}>
                    {pool.name}
                  </option>
                ))}
              </select>
              {pools !== null && options.length === 0 && (
                <p className="text-[11px] text-gray-500 dark:text-gray-400">You&apos;re not in any pools yet.</p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="ticket-subject" className="block text-xs font-bold text-[#0C0F14] dark:text-white">
              Subject
            </label>
            <input
              id="ticket-subject"
              value={subject}
              maxLength={SUBJECT_MAX}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. My contribution wasn't recorded"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ticket-message" className="block text-xs font-bold text-[#0C0F14] dark:text-white">
              Message
            </label>
            <Textarea
              id="ticket-message"
              value={message}
              maxLength={MESSAGE_MAX}
              onChange={(e) => setMessage(e.target.value)}
              rows={6}
              placeholder="What happened, and when?"
              className="rounded-xl bg-white dark:bg-[#0C0F14] border-black/10 dark:border-white/10 text-[#0C0F14] dark:text-white"
            />
            <p className="text-[10px] text-gray-400 text-right">
              {message.length}/{MESSAGE_MAX}
            </p>
          </div>
        </GPCard>

        <GPPrimaryButton loading={sending} onClick={submit}>
          Send ticket
        </GPPrimaryButton>
      </div>
    </main>
  );
}
