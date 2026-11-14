"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { Slider } from "@/components/ui/slider";
import { useGroupPoolService } from "@/services/groupPoolService";
import { track } from "@/lib/analytics";
import { groupPoolCopy } from "@/lib/copy/groupPools";
import { errorDataNumber, resolveGroupPoolError } from "@/lib/groupPoolErrors";
import { lifelinesFor, type RelockPlan } from "@/lib/groupPoolRelock";
import { formatGhs } from "@/lib/pool-format";
import { depositHref } from "@/lib/safeRedirect";
import { GPCard, GPPrimaryButton } from "./ui";

interface RelockReserveCardProps {
  poolId: string;
  userId: string;
  plan: RelockPlan;
  availableBalance: number | null;
  onLocked: () => void;
}

/** Reinstated members only (GP-53): optionally relock up to 3 days' worth of reserve to regain lifelines. */
export function RelockReserveCard({ poolId, userId, plan, availableBalance, onLocked }: RelockReserveCardProps) {
  const router = useRouter();
  const service = useGroupPoolService();
  const copy = groupPoolCopy.relock;
  const [maxAmount, setMaxAmount] = useState(plan.maxAmount);
  const [amount, setAmount] = useState(() => Math.min(plan.unit, plan.maxAmount));
  const [error, setError] = useState<string | null>(null);
  const [locking, setLocking] = useState(false);

  if (maxAmount <= 0) return null;

  const valid = amount > 0 && amount <= maxAmount;
  const restored = lifelinesFor(amount, plan);
  const setClamped = (value: number) => {
    setError(null);
    setAmount(Number.isFinite(value) ? Math.max(0, Math.min(maxAmount, Math.round(value * 100) / 100)) : 0);
  };

  const lock = async () => {
    if (!valid) return;
    setLocking(true);
    setError(null);
    try {
      const result = await service.relockReserve(userId, poolId, amount);
      track("group_reserve_relocked", { poolId, lifelines: result.lifelinesRestored });
      toast.success(copy.success(result.lifelinesRestored));
      onLocked();
    } catch (err) {
      const resolved = resolveGroupPoolError(err);
      if (resolved.code === "INSUFFICIENT_FUNDS") {
        router.push(depositHref(amount, `/pools/group/${poolId}`));
      } else if (resolved.code === "AMOUNT_TOO_HIGH") {
        const serverMax = errorDataNumber(resolved, "maxAmount");
        if (serverMax !== null) {
          setMaxAmount(serverMax);
          setAmount(Math.min(amount, serverMax));
        }
        setError(serverMax !== null ? `You can lock at most ${formatGhs(serverMax)} more.` : resolved.message);
      } else if (resolved.treatment === "inline") {
        setError(resolved.message);
        if (resolved.refetch) onLocked();
      } else {
        toast.error(resolved.message);
      }
    }
    setLocking(false);
  };

  return (
    <GPCard data-testid="relock-reserve">
      <div className="flex items-start gap-3">
        <LifeBuoy className="w-5 h-5 text-[#0D4F3C] dark:text-emerald-300 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-sm font-bold text-[#0C0F14] dark:text-white">{copy.title}</p>
          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">{copy.explainer}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{copy.perLifeline(formatGhs(plan.unit))}</p>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <div className="flex items-center gap-3">
          <label htmlFor="relock-amount" className="text-xs font-bold text-[#0C0F14] dark:text-white shrink-0">
            Amount (GH₵)
          </label>
          <input
            id="relock-amount"
            type="number"
            inputMode="decimal"
            min={0}
            max={maxAmount}
            step="0.01"
            value={Number.isFinite(amount) ? amount : ""}
            onChange={(e) => setClamped(Number(e.target.value))}
            className="w-full h-11 px-3 bg-white dark:bg-[#0C0F14] border border-black/10 dark:border-white/10 rounded-xl text-sm text-[#0C0F14] dark:text-white"
          />
        </div>
        <Slider
          aria-label="Amount to lock"
          min={0}
          max={maxAmount}
          step={0.01}
          value={[amount]}
          onValueChange={([value]) => setClamped(value)}
        />
        <div className="flex justify-between text-[11px] text-gray-500 dark:text-gray-400">
          <span>{formatGhs(0)}</span>
          <span>Up to {formatGhs(maxAmount)}</span>
        </div>
        <p className="text-xs font-semibold text-[#0D4F3C] dark:text-emerald-300" aria-live="polite">
          {copy.preview(restored)}
        </p>
        {availableBalance !== null && amount > availableBalance && (
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Your available balance is {formatGhs(availableBalance)}. You&apos;ll be asked to top up first.
          </p>
        )}
        {error && (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        <GPPrimaryButton className="h-12" disabled={!valid} loading={locking} onClick={lock}>
          {copy.button} {valid ? formatGhs(amount) : ""}
        </GPPrimaryButton>
      </div>
    </GPCard>
  );
}
