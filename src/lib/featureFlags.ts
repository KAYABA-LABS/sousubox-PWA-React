export const groupPoolsEnabled = process.env.NEXT_PUBLIC_GROUP_POOLS === "true";

/**
 * Withdrawals (MM-03) aren't built on the backend yet: `/requestWithdrawal` doesn't exist.
 * While this is off, every /withdraw screen shows "coming soon" instead. Turn it on with
 * NEXT_PUBLIC_WITHDRAWALS=true once the backend ships `POST /users/:userId/withdrawals`
 * (and `api.requestWithdrawal` is pointed at it).
 */
export const withdrawalsEnabled = process.env.NEXT_PUBLIC_WITHDRAWALS === "true";
