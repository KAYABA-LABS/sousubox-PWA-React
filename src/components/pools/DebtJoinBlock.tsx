"use client";

import Link from "next/link";
import { Ban } from "lucide-react";
import { debtCopy } from "@/lib/copy/debt";

/** Shown instead of a Join button while the user owes anything: their pool limit is 0 (DR-05, GP-56). */
export function DebtJoinBlock({ total, className = "" }: { total: number; className?: string }) {
  return (
    <div
      role="status"
      className={`rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 p-4 space-y-3 ${className}`}
    >
      <p className="flex items-start gap-2 text-sm font-medium text-red-800 dark:text-red-300">
        <Ban className="w-4 h-4 shrink-0 mt-0.5" /> {debtCopy.joinBlocked(total)}
      </p>
      <Link
        href="/pools/debts"
        className="flex items-center justify-center w-full h-12 rounded-full bg-[#0D4F3C] hover:bg-[#156B53] text-white text-sm font-bold"
      >
        {debtCopy.joinBlockedAction}
      </Link>
    </div>
  );
}
