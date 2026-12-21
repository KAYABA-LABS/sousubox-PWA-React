import { groupPoolCopy } from "@/lib/copy/groupPools";

/** Why a group pool's payouts stopped, or null for reasons we have no copy for. */
export function pauseReasonText(pauseReason: string | null | undefined): string | null {
  switch (pauseReason) {
    case "DEFAULT_THRESHOLD":
      return groupPoolCopy.paused.reasons.DEFAULT_THRESHOLD;
    case "BOND_EXHAUSTED":
      return groupPoolCopy.paused.reasons.BOND_EXHAUSTED;
    default:
      return null;
  }
}

/** Shown on a pool's page while its payouts are paused. */
export function PausedBanner({ pauseReason }: { pauseReason: string | null | undefined }) {
  const reason = pauseReasonText(pauseReason);
  return (
    <div role="status" className="rounded-sb-card border border-sb-amber/30 bg-sb-amber-tint p-5">
      <p className="text-[15px] font-semibold text-sb-ink">{groupPoolCopy.paused.title}</p>
      {reason && <p className="mt-1 text-[14px] font-medium leading-relaxed text-sb-ink">{reason}</p>}
      <p className="mt-1 text-[14px] leading-relaxed text-sb-ink-2">{groupPoolCopy.paused.body}</p>
    </div>
  );
}
