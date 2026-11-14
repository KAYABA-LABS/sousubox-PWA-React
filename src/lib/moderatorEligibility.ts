import type { EligibilityFailure, EligibilityFailureCode, ModeratorEligibilitySnapshot } from "@/lib/api";
import { formatGhs } from "@/lib/pool-format";

type Snapshot = Partial<ModeratorEligibilitySnapshot> | null | undefined;

interface EligibilityCheck {
  code: EligibilityFailureCode;
  label: string;
  /** Plain-language explanation shown when the check fails. Overrides the backend message. */
  hint?: string;
  /** The user's value, formatted, or null when the snapshot doesn't have it. */
  value: (s: NonNullable<Snapshot>) => string | null;
  /** The threshold, formatted, or null when there isn't one (e.g. KYC). */
  required: (s: NonNullable<Snapshot>) => string | null;
}

const num = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);
const show = (value: unknown, suffix = "") => {
  const n = num(value);
  return n === null ? null : `${Number.isInteger(n) ? n : n.toFixed(1)}${suffix}`;
};
const stat = (key: string) => (s: NonNullable<Snapshot>) => show(s.stats?.[key]);
const req = (key: string, suffix = "") => (s: NonNullable<Snapshot>) => show(s.required?.[key], suffix);

/** Every gate `checkModeratorEligibility` runs (GP-03 / A8), in the order shown to the user. */
export const ELIGIBILITY_CHECKS: readonly EligibilityCheck[] = [
  {
    code: "KYC_REQUIRED",
    label: "ID verified",
    value: (s) => (typeof s.kycStatus === "string" ? s.kycStatus.replace(/_/g, " ").toLowerCase() : null),
    required: () => null,
  },
  {
    code: "OUTSTANDING_DEBT",
    label: "No unpaid balance",
    value: (s) => (num(s.amountOwedBalance) !== null ? formatGhs(s.amountOwedBalance) : null),
    required: () => formatGhs(0),
  },
  {
    code: "OUTSTANDING_GROUP_DEBT",
    label: "No unpaid group pool debt",
    value: (s) => (num(s.groupDebtOutstanding) !== null ? formatGhs(s.groupDebtOutstanding) : null),
    required: () => formatGhs(0),
  },
  {
    code: "ACCOUNT_TOO_NEW",
    label: "Account age",
    value: (s) => show(s.accountAgeDays, " days"),
    required: req("minAccountAgeDays", " days"),
  },
  {
    code: "NOT_ENOUGH_ACTIVE_DAYS",
    label: "Active days",
    hint: "Days you've been active on SousuBoxx: saving, contributing or managing your account.",
    value: (s) => show(s.stats?.totalActiveDays, " days"),
    required: req("moderatorMinTotalActiveDays", " days"),
  },
  {
    code: "NOT_ENOUGH_COMPLETED_POOLS",
    label: "Completed pools",
    hint: "Only pools you finished without ever defaulting count.",
    value: (s) => show(s.completedPools),
    required: req("minCompletedPools"),
  },
  {
    code: "REPUTATION_TOO_LOW",
    label: "Reputation score",
    value: (s) => show(s.reputationScore),
    required: req("minReputation"),
  },
  {
    code: "CONTRIBUTION_SCORE_TOO_LOW",
    label: "Contribution score",
    hint: "Grows as you make contributions in full.",
    value: stat("contributionScore"),
    required: req("moderatorMinContributionScore"),
  },
  {
    code: "RELIABILITY_SCORE_TOO_LOW",
    label: "Reliability score",
    hint: "Grows as you pay on time and avoid missed days.",
    value: stat("reliabilityScore"),
    required: req("moderatorMinReliabilityScore"),
  },
  {
    code: "TRUST_SCORE_TOO_LOW",
    label: "Trust score",
    hint: "Grows with verified details, good reviews and no disputes.",
    value: stat("trustScore"),
    required: req("moderatorMinTrustScore"),
  },
  {
    code: "COMPLETION_SCORE_TOO_LOW",
    label: "Pool completion score",
    hint: "Grows as you finish pools without defaulting.",
    value: stat("completionScore"),
    required: req("moderatorMinCompletionScore"),
  },
];

export interface EligibilityRow {
  code: string;
  label: string;
  met: boolean;
  message: string | null;
  value: string | null;
  required: string | null;
}

/** One row per known check, then any failure code this client doesn't know yet. */
export function eligibilityRows(failures: EligibilityFailure[] | undefined, snapshot: Snapshot): EligibilityRow[] {
  const list = failures ?? [];
  const rows: EligibilityRow[] = ELIGIBILITY_CHECKS.map((check) => {
    const failure = failureFor(list, check.code);
    return {
      code: check.code,
      label: check.label,
      met: !failure,
      message: failure ? check.hint ?? failure.message : null,
      value: snapshot ? check.value(snapshot) : null,
      required: snapshot ? check.required(snapshot) : null,
    };
  });
  for (const failure of list) {
    if (!ELIGIBILITY_CHECKS.some((c) => c.code === failure.code)) {
      rows.push({ code: failure.code, label: failure.message, met: false, message: null, value: null, required: null });
    }
  }
  return rows;
}

export function failureFor(failures: EligibilityFailure[] | undefined, code: string) {
  return failures?.find((f) => f.code === code) ?? null;
}
