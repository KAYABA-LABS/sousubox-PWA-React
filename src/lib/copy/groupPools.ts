import { formatGHS as formatGhs } from "@/lib/format";

/** User-facing strings for group pools (plan §9). */
export const groupPoolCopy = {
  joinWithCode: "Join with code",
  codeHint: "8-character code from your group's moderator",

  money: {
    summary: (joinAmount: number) =>
      `To join you'll pay ${formatGhs(joinAmount)} when the moderator approves you. Nothing is charged now.`,
    reserve: (securityReserve: number) =>
      `Security reserve ${formatGhs(securityReserve)}: refundable. It covers you if you miss a day.`,
    fee: (joiningFee: number) => `Joining fee ${formatGhs(joiningFee)}: one-time, non-refundable.`,
    rhythm: (contributionAmount: number, payoutIntervalDays: number, payoutAmount: number) =>
      `You'll contribute ${formatGhs(contributionAmount)} every day. Every ${payoutIntervalDays} ${
        payoutIntervalDays === 1 ? "day" : "days"
      }, one member receives ${formatGhs(payoutAmount)}.`,
  },

  consent: {
    heading: "Missed payments are visible to your group",
    /** Fallback only: the drawer shows the API's `debtVisibilityNotice`, which is the source of truth. */
    summary:
      "If you miss contributions and the moderator's guarantee covers you, other members of this pool will see your name, profile photo, how much you owe, the days you missed and what you've repaid. Your phone number and email are never shown.",
    checkbox: "I understand and agree.",
  },

  autoCharge: {
    question: "If the moderator accepts later, charge my wallet automatically?",
    explainer:
      "If you're approved while your balance is too low, your request waits for you to top up. Choose what happens when the money arrives.",
    yes: "Yes, charge me automatically",
    yesHint: "As soon as your balance covers the join amount, we charge you and you join the pool.",
    no: "No, let the request expire",
    noHint: "You won't be charged. Finish joining yourself before the deadline, or the request expires.",
  },

  rejoinNotAllowed: "You left or were removed from this pool and can't rejoin it.",

  platformRules: {
    title: "Platform rules",
    badge: "Platform rule",
    explainer: "The late fee and lifelines are set by SousuBoxx for every group pool. Moderators can't change them.",
    lateFee: (rate: string) => `Late fee: ${rate} of the day's amount when your reserve covers a missed day`,
    lifelines: (count: number) => `Lifelines: ${count} missed ${count === 1 ? "day" : "days"} your reserve can cover`,
    lockedAfterCreate:
      "Amounts, size, payout settings and rules are fixed once you create the pool. Only the name and description can be changed, while the pool is forming.",
  },

  edit: {
    readOnlyTitle: "This pool can't be edited now",
    readOnlyNotForming: "Pools can only be edited while they're forming. Once a pool starts, its details are fixed.",
    onlyNameAndDescription: "Only the name and description can be changed. Everything else was fixed when the pool was created.",
  },

  orderAcceptance: {
    deadline: (when: string) => `Accept by ${when}. After this your slot is assigned at random.`,
    noDeadline: "Once the pool is full, members have 24 hours to accept. After that, your slot is assigned at random.",
  },

  relock: {
    title: "Rebuild your safety net",
    explainer:
      "You were reinstated after repaying your debt, so you have no reserve or lifelines right now. You can lock some money as a reserve to get lifelines back.",
    perLifeline: (unit: string) => `Each ${unit} locked restores 1 lifeline (up to 3).`,
    preview: (lifelines: number) =>
      lifelines === 0 ? "This amount won't restore a lifeline yet." : `This restores ${lifelines} ${lifelines === 1 ? "lifeline" : "lifelines"}.`,
    button: "Lock reserve",
    success: (lifelines: number) =>
      lifelines > 0 ? `Reserve locked: ${lifelines} ${lifelines === 1 ? "lifeline" : "lifelines"} restored` : "Reserve locked",
    full: "Your reserve is already at the maximum.",
  },

  paused: {
    title: "Payouts are on hold",
    body: "Keep contributing as normal. The pool resumes once the debt is repaid or covered by the platform, and held payouts are then paid in order.",
    reasons: {
      DEFAULT_THRESHOLD: "Too many members missed payments, so payouts are on hold until debts are repaid.",
      BOND_EXHAUSTED: "The moderator's guarantee couldn't cover some missed days, so payouts are on hold until they're covered.",
    },
  },

  movedToEnd:
    "You missed payments, so you'll now be paid last. This doesn't change after you repay, and any debt you still owe is taken from your payout first.",

  reportProblem: "Report a problem with this pool",

  manualOrderCheckbox: (position: number | null) =>
    position
      ? `I accept this payout order. I'll receive my payout in position ${position}.`
      : "I accept this payout order. I'll be added after the members listed.",

  requestSent: (moderatorFirstName: string, expiresAt: string) =>
    `Request sent to ${moderatorFirstName}. We'll let you know when they respond. Requests expire on ${expiresAt}.`,

  awaitingFunds: (shortfall: string, deadline: string) =>
    `You're approved! Add ${shortfall} to your balance by ${deadline} to take your spot. Spots aren't held, so if the pool fills first you'll miss out.`,
  topUpAndComplete: "Top up & complete",
  rejected: "The moderator didn't accept your request for this pool.",

  /** `lateFee` is preformatted, e.g. "5%". */
  lifelinesTooltip: (lateFee: string, contributionLifelines: number) =>
    `If you miss a day, it's paid from your reserve plus a ${lateFee} late fee, using one of your ${contributionLifelines} lifelines. When those run out, the moderator's guarantee covers you and you owe it back.`,

  bondMember: (remaining: number, total: number, coveragePercent: number) =>
    `Moderator's guarantee: ${formatGhs(remaining)} of ${formatGhs(total)} left · covers ${coveragePercent}% of the pool`,

  debtBlocker: (total: number) =>
    `You have unpaid group pool debt (${formatGhs(total)}). Repay it to join another pool.`,
  ownDebt: (amountOwed: number) =>
    `You owe ${formatGhs(amountOwed)} to this pool. Repaying it lets you join new pools and keeps payouts flowing.`,
};
