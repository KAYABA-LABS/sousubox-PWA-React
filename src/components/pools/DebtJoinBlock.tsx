"use client";

import { Ban } from "lucide-react";
import { LinkButton } from "@/components/ds";
import { debtCopy } from "@/lib/copy/debt";

/** Where "See what I owe" goes: the debt card in the Pools screen's group pool activity. */
export const DEBTS_HREF = "/pools#what-i-owe";

/** Shown instead of a Join button while the user owes anything: their pool limit is 0 (DR-05, GP-56). */
export function DebtJoinBlock({ total, className = "" }: { total: number; className?: string }) {
  return (
    <div role="status" className={`flex flex-col gap-3 rounded-2xl border border-sb-danger/20 bg-sb-danger-tint p-4 ${className}`}>
      <p className="flex items-start gap-2 text-[14px] font-medium text-sb-danger">
        <Ban aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> {debtCopy.joinBlocked(total)}
      </p>
      <LinkButton href={DEBTS_HREF} variant="primary" size="lg" className="w-full">
        {debtCopy.joinBlockedAction}
      </LinkButton>
    </div>
  );
}
