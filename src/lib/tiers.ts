/** Canonical order and limits; mirrors the backend's TIER_ORDER / TIER_MAX_POOLS (F3, UT-02, UT-03). */
export const TIER_ORDER = ["SILVER", "GOLD", "PLATINUM"] as const;
export type Tier = (typeof TIER_ORDER)[number];

export const TIER_MAX_POOLS: Record<Tier, number> = { SILVER: 3, GOLD: 5, PLATINUM: 10 };

export const TIER_INFO: Record<Tier, { label: string; description: string }> = {
  SILVER: {
    label: "Silver",
    description: "Up to 3 pools. Build your reputation to reach Gold.",
  },
  GOLD: {
    label: "Gold",
    description: "Up to 5 pools. Gold is the highest tier you can reach through reputation.",
  },
  PLATINUM: {
    label: "Platinum",
    description: "Up to 10 pools. Platinum is for approved pool moderators.",
  },
};

export function normalizeTier(tier: string | null | undefined): Tier {
  const upper = tier?.toUpperCase();
  return (TIER_ORDER as readonly string[]).includes(upper ?? "") ? (upper as Tier) : "SILVER";
}

/** Negative when `a` ranks below `b`. */
export const compareTiers = (a: string, b: string) => TIER_ORDER.indexOf(normalizeTier(a)) - TIER_ORDER.indexOf(normalizeTier(b));

/** The next tier reachable by reputation: Silver → Gold. Platinum isn't earned that way (moderators only). */
export function nextReputationTier(tier: string | null | undefined): Tier | null {
  return normalizeTier(tier) === "SILVER" ? "GOLD" : null;
}
