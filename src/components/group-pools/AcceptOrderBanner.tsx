"use client";

import { useEffect, useState } from "react";
import { Clock, ListOrdered } from "lucide-react";
import { toast } from "sonner";
import { useGroupPoolService } from "@/services/groupPoolService";
import { resolveGroupPoolError } from "@/lib/groupPoolErrors";
import { groupPoolCopy } from "@/lib/copy/groupPools";
import { formatDateTime } from "@/lib/pool-format";
import { GPPrimaryButton } from "./ui";

/** "5h 12m left" until `deadline`, or null once it has passed or when invalid. */
export function timeLeft(deadline: string | null | undefined, now: number): string | null {
  if (!deadline) return null;
  const ms = new Date(deadline).getTime() - now;
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const minutes = Math.ceil(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}h ${minutes % 60}m left` : `${minutes}m left`;
}

/** Re-renders every minute so the countdown stays current. */
function useNow(enabled: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, [enabled]);
  return now;
}

/**
 * Shown on forming MANUAL pools. The API can't yet say whether *this* member
 * must accept (backend request B3), so a NOTHING_TO_ACCEPT reply simply
 * confirms they're up to date. Once the pool is full, holdouts have 24 hours;
 * after that their slot is assigned at random (GP-44). `deadline` is the pool's
 * `orderAcceptanceDeadline` when the API provides it.
 */
export function AcceptOrderBanner({
  poolId,
  userId,
  deadline,
}: {
  poolId: string;
  userId: string;
  deadline?: string | null;
}) {
  const service = useGroupPoolService();
  const [accepting, setAccepting] = useState(false);
  const [done, setDone] = useState(false);
  const now = useNow(!!deadline && !done);
  if (done) return null;
  const remaining = timeLeft(deadline, now);

  const accept = async () => {
    setAccepting(true);
    try {
      await service.acceptOrder(userId, poolId);
      toast.success("Payout order accepted");
      setDone(true);
    } catch (err) {
      const error = resolveGroupPoolError(err);
      if (error.code === "NOTHING_TO_ACCEPT") {
        toast("You're up to date — nothing new to accept.");
        setDone(true);
      } else {
        toast.error(error.message);
      }
    }
    setAccepting(false);
  };

  return (
    <div className="rounded-[24px] bg-[#0D4F3C]/5 dark:bg-[#156B53]/10 border border-[#0D4F3C]/15 dark:border-[#156B53]/25 p-5">
      <div className="flex items-start gap-3">
        <ListOrdered className="w-5 h-5 text-[#0D4F3C] dark:text-emerald-300 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-[#0C0F14] dark:text-white">The moderator sets the payout order</p>
          <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
            If your position has changed, accept the new order.
          </p>
          <p className="flex items-start gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 mt-2 leading-relaxed">
            <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              {deadline ? groupPoolCopy.orderAcceptance.deadline(formatDateTime(deadline)) : groupPoolCopy.orderAcceptance.noDeadline}
              {remaining && <strong className="ml-1 font-bold">({remaining})</strong>}
            </span>
          </p>
        </div>
      </div>
      <GPPrimaryButton className="mt-4 h-12" loading={accepting} onClick={accept}>
        Accept payout order
      </GPPrimaryButton>
    </div>
  );
}
