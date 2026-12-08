"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Badge, Card, CardHeader, EmptyNote } from "@/components/ds";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { GroupPoolSwap, GroupPoolSwapStatus } from "@/lib/api";
import { cancelSwap, proposeSwap } from "@/services/moderatorService";
import { runModeratorAction } from "./runModeratorAction";
import type { ModeratorPoolData } from "./ModeratorPoolScreen";

interface PanelProps {
  userId: string;
  data: ModeratorPoolData;
  onChanged: () => Promise<void>;
}

const SWAP_TONE: Record<GroupPoolSwapStatus, "neutral" | "success" | "warning" | "danger"> = {
  PENDING: "warning",
  ACCEPTED: "success",
  REJECTED: "danger",
  EXPIRED: "neutral",
  CANCELLED: "neutral",
};

/** Swap proposals between two payout cycles, with propose, accept state and cancel. */
export function SwapsPanel({ userId, data, onChanged }: PanelProps) {
  const { pool, swaps } = data;
  const [cycleA, setCycleA] = useState(0);
  const [cycleB, setCycleB] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const cyclesValid = cycleA > 0 && cycleB > 0 && cycleA !== cycleB && cycleA <= pool.totalCycles && cycleB <= pool.totalCycles;
  const sorted = [...swaps].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  /** Proposes the swap. Both members must accept it before it takes effect. */
  const propose = async () => {
    setSubmitting(true);
    const ok = await runModeratorAction("Swap proposed", () => proposeSwap(userId, pool.id, cycleA, cycleB));
    setSubmitting(false);
    if (ok) {
      setCycleA(0);
      setCycleB(0);
      await onChanged();
    }
  };

  return (
    <Card className="flex flex-col gap-5">
      <CardHeader icon={ArrowLeftRight} title="Payout swaps" boxedIcon />
      <p className="text-[13px] text-sb-ink-2">
        Swap two cycles&apos; payout slots. Both members in the swap must accept before it takes effect.
      </p>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (cyclesValid) void propose();
        }}
      >
        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-sb-ink">
          Cycle
          <Input
            type="number"
            min={1}
            max={pool.totalCycles}
            value={cycleA || ""}
            onChange={(event) => setCycleA(Number(event.target.value))}
            className="h-11 w-24 rounded-xl"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium text-sb-ink">
          With cycle
          <Input
            type="number"
            min={1}
            max={pool.totalCycles}
            value={cycleB || ""}
            onChange={(event) => setCycleB(Number(event.target.value))}
            className="h-11 w-24 rounded-xl"
          />
        </label>
        <Button type="submit" disabled={!cyclesValid || submitting} className="min-h-11 rounded-full bg-sb-brand-800 px-5 text-white hover:bg-sb-brand-700">
          Propose swap
        </Button>
      </form>
      {!cyclesValid && (cycleA > 0 || cycleB > 0) && (
        <p className="text-[12px] text-sb-danger">Pick two different cycles between 1 and {pool.totalCycles}.</p>
      )}

      {sorted.length === 0 ? (
        <EmptyNote>No swaps have been proposed for this pool.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-2 border-t border-sb-line pt-4">
          {sorted.map((swap) => (
            <SwapRow key={swap.id} swap={swap} userId={userId} onChanged={onChanged} />
          ))}
        </ul>
      )}
    </Card>
  );
}

/** One swap: cycles, acceptance state, and cancel while it is still pending. */
function SwapRow({ swap, userId, onChanged }: { swap: GroupPoolSwap; userId: string; onChanged: () => Promise<void> }) {
  const acceptedCount = (swap.acceptedAAt ? 1 : 0) + (swap.acceptedBAt ? 1 : 0);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sb-line p-4">
      <div>
        <p className="text-[14px] font-semibold text-sb-ink">
          Cycle {swap.cycleA} ↔ cycle {swap.cycleB}
        </p>
        <p className="text-[12px] text-sb-ink-2">
          {acceptedCount} of 2 accepted · expires {new Date(swap.expiresAt).toLocaleDateString("en-GB")}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Badge tone={SWAP_TONE[swap.status]}>{swap.status.toLowerCase()}</Badge>
        {swap.status === "PENDING" && (
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              runModeratorAction("Swap cancelled", () => cancelSwap(userId, swap.id)).then((ok) => {
                if (ok) void onChanged();
                return ok;
              })
            }
            className="min-h-9 rounded-full text-[13px]"
          >
            Cancel
          </Button>
        )}
      </div>
    </li>
  );
}
