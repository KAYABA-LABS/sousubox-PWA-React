import { formatGHS as formatGhs } from "@/lib/format";

/** User-facing strings for platform and group debt (Business decisions DR-01 to DR-06, A1, GP-54/55). */
export const debtCopy = {
  pageTitle: "What I owe",
  platformTitle: "Owed to SousuBoxx",
  platformExplainer:
    "When you run out of lifelines in a pool, SousuBoxx pays your missed days for you and you owe that amount back.",
  breakdown: {
    owed: "Debt",
    premium: "Redemption premium (12.5%)",
    total: "To clear it now",
  },
  redeem: (total: number) => `Repay ${formatGhs(total)}`,
  redeemed: "Debt repaid. Your pools are back to normal.",
  groupTitle: "Owed to group pools",
  groupExplainer: "Group pool debt has no premium. It goes back to the pool that covered you.",

  howItWorks: "How repayment works",
  rules: [
    "Any deposit repays your debt automatically, platform debt first, then group debts from the oldest. Platform debt is repaid at the amount owed plus 12.5%.",
    "When your platform debt reaches zero, you're reinstated in your pools.",
    "If a payout is due to you while you owe, the debt is taken from the payout first and you get the rest.",
    "You can't join any pool while you owe anything: your pool limit is 0 until it's cleared.",
  ],

  allClear: "You don't owe anything",
  allClearHint: "Missed days covered for you would show up here.",

  joinBlocked: (total: number) =>
    `You owe ${formatGhs(total)}. You can't join a pool until it's repaid.`,
  joinBlockedAction: "See what I owe",

  payoutDebtDeducted: (amount: number) => `${formatGhs(amount)} went to your debt`,
};
