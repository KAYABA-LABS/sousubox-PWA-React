"use client";

import { ApiError, api, type BackendEnvelope, type InstrumentType, type SavingsGoal } from "@/lib/api";

type SavingsInstrument = Record<string, unknown>;

function requireInstrument(result: { success: boolean; data?: SavingsInstrument; message?: string; error?: string }, action: string): SavingsInstrument {
  if (!result.success || !result.data) {
    throw new ApiError(result.message || result.error || `Failed to ${action}`, result.error);
  }
  return result.data;
}

export function useSavingsService() {
  const getInstrument = async (userId: string, type: InstrumentType): Promise<SavingsInstrument> => {
    const result = type === "AUTOSAVE"
      ? await api.getAutoSaveInstrument(userId)
      : type === "TIMELOCK_VAULT"
        ? await api.getTimeLockInstrument(userId)
        : type === "FLEXIBLE_SAVINGS"
          ? await api.getFlexibleSavingsInstrument(userId)
          : await api.getTargetFundInstrument(userId);
    return requireInstrument(result, "load savings instrument");
  };

  const activate = async (
    request: Promise<BackendEnvelope<SavingsInstrument>>,
    action: string,
  ): Promise<SavingsInstrument> => {
    const result = await request;
    if (!result.success || !result.data) {
      throw new ApiError(result.message || result.error || `Failed to ${action}`, result.error);
    }
    return result.data;
  };

  const activatePlan = async (userId: string, type: InstrumentType, data: Record<string, unknown>) => {
    const instrument = await getInstrument(userId, type);
    if (instrument.status !== "INACTIVE" || typeof instrument.id !== "string") {
      throw new ApiError("No inactive savings instrument is available for this plan", "INSTRUMENT_NOT_INACTIVE");
    }

    if (type === "AUTOSAVE") return activate(api.activateAutoSave(userId, instrument.id, data), "activate Auto-Save");
    if (type === "TIMELOCK_VAULT") return activate(api.activateTimeLock(userId, instrument.id, data), "activate TimeLock Vault");
    if (type === "FLEXIBLE_SAVINGS") return activate(api.activateFlexibleSavings(userId, instrument.id, data), "activate Flexible Savings");
    return activate(api.activateTargetFund(userId, instrument.id, data), "activate Target Fund");
  };

  return {
    getSavingsGoals: async (userId: string): Promise<SavingsGoal[]> => {
      const result = await api.getSavingsInstruments(userId);
      if (!result.success || !Array.isArray(result.data)) {
        throw new ApiError(result.message || result.error || "Failed to load savings instruments", result.error);
      }

      const now = Date.now();
      return result.data.map((item): SavingsGoal => {
        const dueMs = item.targetDate ? new Date(String(item.targetDate)).getTime() - now : null;
        const dueDays = dueMs !== null ? Math.ceil(dueMs / 86_400_000) : null;
        return {
          id: String(item.id),
          name: String(item.name ?? "Savings"),
          type: item.type as InstrumentType,
          status: item.status as SavingsGoal["status"],
          balance: Number(item.currentAmount ?? 0),
          target: Number(item.targetAmount ?? 0),
          dueDays,
          createdAt: String(item.createdAt ?? ""),
          updatedAt: String(item.updatedAt ?? ""),
        };
      });
    },

    getInstrumentById: async (userId: string, instrumentId: string) => {
      const result = await api.getSavingsInstrumentById(userId, instrumentId);
      return requireInstrument(result, "load savings instrument");
    },

    getInstrumentByType: getInstrument,

    getAutoSave: async (userId: string) => getInstrument(userId, "AUTOSAVE"),
    getTimeLock: async (userId: string) => getInstrument(userId, "TIMELOCK_VAULT"),
    getFlexibleSavings: async (userId: string) => getInstrument(userId, "FLEXIBLE_SAVINGS"),
    getTargetFund: async (userId: string) => getInstrument(userId, "TARGET_FUND"),
    activatePlan,

    activateAutoSave: async (userId: string, instrumentId: string, data: Record<string, unknown>) =>
      activate(api.activateAutoSave(userId, instrumentId, data), "activate Auto-Save"),
    activateTimeLock: async (userId: string, instrumentId: string, data: Record<string, unknown>) =>
      activate(api.activateTimeLock(userId, instrumentId, data), "activate TimeLock Vault"),
    activateFlexibleSavings: async (userId: string, instrumentId: string, data: Record<string, unknown>) =>
      activate(api.activateFlexibleSavings(userId, instrumentId, data), "activate Flexible Savings"),
    activateTargetFund: async (userId: string, instrumentId: string, data: Record<string, unknown>) =>
      activate(api.activateTargetFund(userId, instrumentId, data), "activate Target Fund"),
  };
}
