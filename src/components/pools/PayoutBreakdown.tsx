import { formatGHS, humanizeEnum } from "@/lib/format";

interface PayoutInputs {
  intervalDays?: number | null;
  members: number;
  contribution: number;
  payout: number;
}

export interface PayoutMath {
  gross: number;
  fee: number;
  feePercent: number;
}

/** Gross pool, platform fee and fee rate for one cycle, or null when the inputs can't explain the payout. */
export function explainPayout({ intervalDays, members, contribution, payout }: PayoutInputs): PayoutMath | null {
  if (!intervalDays || intervalDays < 1 || members < 1 || contribution <= 0) return null;
  const gross = contribution * intervalDays * members;
  const fee = gross - payout;
  if (fee < 0) return null;
  return { gross, fee, feePercent: Math.round((fee / gross) * 1000) / 10 };
}

/** Plain-language interval: "day", "week" or "4 days". */
export function intervalLabel(days: number) {
  if (days === 1) return "day";
  if (days === 7) return "week";
  return `${days} days`;
}

// The template generator writes its own maths into the description; once the ledger shows it, repeating it is noise.
const GENERATED_MATHS = /gross pool of/i;

/** One label and amount line of the payout ledger, with an optional note on how it was worked out. */
function Line({ label, note, value }: { label: string; note?: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6">
      <dt className="min-w-0">
        <span className="block text-[14px] text-sb-ink">{label}</span>
        {note && <span className="mt-0.5 block text-[13px] text-sb-ink-2 tabular">{note}</span>}
      </dt>
      <dd className="shrink-0 text-[15px] font-medium whitespace-nowrap text-sb-ink tabular">{value}</dd>
    </div>
  );
}

interface PayoutBreakdownProps extends PayoutInputs {
  /** Template pools carry a tier; group pools have none. */
  tier?: string | null;
  /** Show the tier eyebrow; off when the surrounding header already names the tier. */
  showTier?: boolean;
  description?: string | null;
}

/** Left pane of the pool summary: how a cycle's pool turns into one member's payout, as a short ledger. */
export function PayoutBreakdown({ tier, showTier = true, description, ...inputs }: PayoutBreakdownProps) {
  const math = explainPayout(inputs);
  const showDescription = !!description && !(math && GENERATED_MATHS.test(description));
  const { members, contribution, payout, intervalDays } = inputs;

  return (
    <div>
      {showTier && tier && <p className="text-[13px] font-semibold text-sb-brand-700 dark:text-sb-brand-400">{humanizeEnum(tier)} tier</p>}
      {!math && <h2 className={`${showTier ? "mt-2" : ""} text-[20px] leading-snug font-semibold text-sb-ink sm:text-[22px]`}>How this pool works</h2>}
      {math && intervalDays && (
        <>
          <h2 className={`${showTier ? "mt-2" : ""} max-w-[30ch] text-[20px] leading-snug font-semibold text-balance text-sb-ink sm:text-[22px]`}>
            Every {intervalLabel(intervalDays)}, one member is paid out
          </h2>
          <dl className="mt-6 max-w-md space-y-3">
            <Line
              label="Pool collected"
              note={`${members} members × ${formatGHS(contribution)} × ${intervalDays} ${intervalDays === 1 ? "day" : "days"}`}
              value={formatGHS(math.gross)}
            />
            <Line label={`Platform fee (${math.feePercent}%)`} value={`− ${formatGHS(math.fee)}`} />
            <div className="flex items-baseline justify-between gap-6 border-t border-sb-line pt-4">
              <dt className="min-w-0 text-[14px] font-semibold text-sb-ink">Recipient receives</dt>
              <dd className="shrink-0 text-[22px] leading-8 font-semibold whitespace-nowrap text-sb-brand-700 tabular sm:text-[26px] dark:text-sb-brand-400">{formatGHS(payout)}</dd>
            </div>
          </dl>
        </>
      )}
      {showDescription && <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-pretty text-sb-ink-2">{description}</p>}
    </div>
  );
}
