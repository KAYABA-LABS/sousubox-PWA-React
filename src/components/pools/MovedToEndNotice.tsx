import { ArrowDownToLine } from "lucide-react";
import { groupPoolCopy } from "@/lib/copy/groupPools";

/** A member who defaults before being paid moves to the end of the payout order, permanently (Business decision 2). */
export function MovedToEndNotice() {
  return (
    <div role="status" className="rounded-[24px] bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 p-5 flex items-start gap-3">
      <ArrowDownToLine className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-bold text-red-800 dark:text-red-300">Your payout slot has moved to the end of the order</p>
        <p className="mt-1 text-xs text-red-900/80 dark:text-red-200/80 leading-relaxed">{groupPoolCopy.movedToEnd}</p>
      </div>
    </div>
  );
}
