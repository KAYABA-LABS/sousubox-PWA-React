/** Platform debt is redeemed at owed × 1.125 (DR-04); mirrors the backend's REDEMPTION_PREMIUM_RATE. */
export const REDEMPTION_PREMIUM_RATE = 0.125;

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface RedemptionBreakdown {
  owed: number;
  premium: number;
  total: number;
}

/** Same rounding as the backend's computeRedemptionAmountDue. Prefer the API's `redemptionAmountDue` when it is given. */
export function redemptionBreakdown(owed: number, redemptionAmountDue?: number | null): RedemptionBreakdown {
  const safeOwed = Number.isFinite(owed) && owed > 0 ? owed : 0;
  const total =
    typeof redemptionAmountDue === "number" && Number.isFinite(redemptionAmountDue) && redemptionAmountDue > 0
      ? redemptionAmountDue
      : round2(safeOwed * (1 + REDEMPTION_PREMIUM_RATE));
  return { owed: safeOwed, premium: round2(total - safeOwed), total };
}
