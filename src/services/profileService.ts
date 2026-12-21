"use client";

import { useMemo } from "react";
import { ApiError, api, type ReferralHistory, type UserReferral, type UserStats } from "@/lib/api";

export async function getReferralHistory(userId: string, page = 1, limit = 20): Promise<ReferralHistory> {
  const result = await api.getReferralHistory(userId, page, limit);
  if (!result.success) {
    throw new ApiError(result.message || result.error || "Failed to load referral history", result.error);
  }
  if (!result.data) {
    throw new ApiError("Incomplete response while trying to load referral history", "INCOMPLETE_REFERRAL_HISTORY_RESPONSE");
  }
  return result.data;
}

export function useProfileService() {
  return useMemo(() => ({
    getUserStats: async (userId: string): Promise<UserStats | null> => {
      try {
        const result = await api.getUserStats(userId);
        return result.success && result.data ? result.data : null;
      } catch {
        return null;
      }
    },
    getUserReferral: async (userId: string): Promise<UserReferral> => {
      const result = await api.getUserReferral(userId);
      if (!result.success || !result.data) {
        throw new ApiError(result.message || result.error || "Failed to load referral summary", result.error);
      }
      return result.data;
    },
    getReferralHistory,
  }), []);
}
