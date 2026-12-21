import { cn } from "@/lib/utils";

interface SegmentMeterProps {
  filled: number;
  total: number;
  /** Screen-reader description, e.g. "4 of 10 seats filled". */
  label: string;
  className?: string;
}

const MAX_SEGMENTS = 30;

/** One segment per seat or cycle, filled left to right; falls back to a continuous bar past 30. */
export function SegmentMeter({ filled, total, label, className }: SegmentMeterProps) {
  const safeTotal = Math.max(1, total);
  const safeFilled = Math.min(safeTotal, Math.max(0, filled));

  if (safeTotal > MAX_SEGMENTS) {
    return (
      <div role="img" aria-label={label} className={cn("h-1.5 overflow-hidden rounded-full bg-sb-line-strong", className)}>
        <div className="h-full rounded-full bg-sb-brand-600" style={{ width: `${(safeFilled / safeTotal) * 100}%` }} />
      </div>
    );
  }

  return (
    <div role="img" aria-label={label} className={cn("flex gap-1", className)}>
      {Array.from({ length: safeTotal }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={cn("h-1.5 min-w-0 flex-1 rounded-full", index < safeFilled ? "bg-sb-brand-600" : "bg-sb-line-strong")}
        />
      ))}
    </div>
  );
}
