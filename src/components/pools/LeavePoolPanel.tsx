"use client";

import { useState } from "react";
import { toast } from "sonner";
import { LogOut } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { usePoolService } from "@/services/poolService";

interface LeavePoolPanelProps {
  userId: string;
  poolId: string;
  /** Called after the membership is removed, so the page can leave the pool screen. */
  onLeft: () => void;
}

/** Leave-pool action for a forming pool, behind a confirmation dialog. */
export function LeavePoolPanel({ userId, poolId, onLeft }: LeavePoolPanelProps) {
  const poolService = usePoolService();
  const [pending, setPending] = useState(false);

  /** Removes the membership; the backend refunds the reserve and refuses once the pool has started. */
  const leave = async () => {
    setPending(true);
    try {
      await poolService.leavePool(userId, poolId);
      toast.success("You left the pool");
      onLeft();
    } catch (cause) {
      toast.error("Could not leave the pool", {
        description: cause instanceof Error ? cause.message : "Try again.",
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="rounded-sb-card border border-sb-line bg-sb-surface p-5 shadow-sb-card sm:p-6 md:flex md:items-center md:justify-between md:gap-8">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-sb-ink">Leave this pool</h2>
        <p className="mt-1 max-w-[56ch] text-[14px] text-sb-ink-2">
          You can leave while the pool is still forming. Your security reserve is refunded. The entry fee is not.
        </p>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button
            type="button"
            disabled={pending}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 md:mt-0 md:w-auto md:shrink-0 md:px-6 rounded-full border border-sb-danger/40 px-4 text-[14px] font-semibold text-sb-danger transition-colors hover:bg-sb-danger-tint focus-visible:outline-2 focus-visible:outline-sb-danger disabled:pointer-events-none disabled:opacity-50"
          >
            <LogOut aria-hidden="true" className="size-4" /> Leave pool
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent className="sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Leave this pool?</AlertDialogTitle>
            <AlertDialogDescription className="text-sb-ink-2">
              Your seat is released and you will not receive contributions or payouts from this pool. This cannot be undone,
              and you would need to request to join again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Stay in pool</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void leave();
              }}
              disabled={pending}
              className="rounded-full bg-sb-danger text-white hover:bg-sb-danger/90"
            >
              {pending ? "Leaving…" : "Leave pool"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
