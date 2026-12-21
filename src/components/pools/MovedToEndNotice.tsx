import { ArrowDownToLine } from "lucide-react";
import { groupPoolCopy } from "@/lib/copy/groupPools";

/** A member who defaults before being paid moves to the end of the payout order, permanently (Business decision 2). */
export function MovedToEndNotice() {
  return (
    <div role="status" className="rounded-sb-card bg-sb-danger-tint border border-sb-danger/30 p-5 flex items-start gap-3">
      <ArrowDownToLine className="w-5 h-5 text-sb-danger shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-bold text-sb-danger">Your payout slot has moved to the end of the order</p>
        <p className="mt-1 text-xs text-sb-ink-2 leading-relaxed">{groupPoolCopy.movedToEnd}</p>
      </div>
    </div>
  );
}
