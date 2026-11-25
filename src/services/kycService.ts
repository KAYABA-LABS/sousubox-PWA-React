"use client";

import { useMemo } from "react";
import { api, type KycStatus, type KycSession } from "@/lib/api";

export type KycDetails = KycStatus & {
  submittedAt: string;
  verifiedAt?: string;
  expiresAt?: string;
  rejectionReason?: string;
};

export function useKycService() {
  return useMemo(() => ({
    getStatus: async (userId: string): Promise<KycDetails> => {
      const result = await api.getKycStatus(userId);
      if (!result.success || !result.data) {
        throw new Error(result.message || result.error || "Failed to fetch identity verification status");
      }
      return result.data;
    },

    createSession: async (
      userId: string,
      options?: {
        callback?: string;
        callback_method?: "initiator" | "completer" | "both";
        metadata?: Record<string, unknown>;
        language?: string;
      }
    ): Promise<KycSession> => {
      const result = await api.createKycSession(userId, options);
      return result.data;
    },
  }), []);
}
