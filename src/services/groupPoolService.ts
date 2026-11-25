import {
  api,
  ApiError,
  type GroupPoolDebt,
  type GroupPoolEnvelope,
  type GroupPoolJoinRequest,
  type GroupPoolPreview,
  type GroupPoolSwap,
  type GroupPoolTransparency,
  type MyGroupPoolDebts,
  type RelockGroupPoolReserveResult,
  type RepayGroupPoolDebtResult,
  type GroupPoolJoinRequestInput,
  type ModeratorApplicationStatus,
  type ModeratedGroupPoolOverview,
  type ModeratorEarningsOverview,
} from "@/lib/api";

function requireGroupPoolData<T>(result: GroupPoolEnvelope<T>, action: string): T {
  if (!result.success) {
    throw new ApiError(result.message || result.error || `Failed to ${action}`, result.error);
  }
  if (result.data === undefined || result.data === null) {
    throw new ApiError(`Incomplete response while trying to ${action}`, "INCOMPLETE_GROUP_POOL_RESPONSE");
  }
  return result.data;
}

function requireGroupPoolSuccess(result: GroupPoolEnvelope<unknown>, action: string): void {
  if (!result.success) {
    throw new ApiError(result.message || result.error || `Failed to ${action}`, result.error);
  }
}

export const groupPoolService = {
  previewGroupPool: async (userId: string, code: string): Promise<GroupPoolPreview> =>
    requireGroupPoolData(await api.previewGroupPool(userId, code), "preview group pool"),

  requestToJoinGroupPool: async (userId: string, input: GroupPoolJoinRequestInput): Promise<GroupPoolJoinRequest> =>
    requireGroupPoolData(await api.requestToJoinGroupPool(userId, input), "request to join group pool"),

  getMyGroupPoolJoinRequests: async (userId: string): Promise<GroupPoolJoinRequest[]> =>
    requireGroupPoolData(await api.getMyGroupPoolJoinRequests(userId), "load group-pool requests"),

  cancelGroupPoolJoinRequest: async (userId: string, requestId: string): Promise<void> =>
    requireGroupPoolSuccess(await api.cancelGroupPoolJoinRequest(userId, requestId), "cancel group-pool request"),

  completeGroupPoolJoin: async (userId: string, requestId: string): Promise<{ status: "JOINED" }> =>
    requireGroupPoolData(await api.completeGroupPoolJoin(userId, requestId), "complete group-pool join"),

  acceptGroupPoolPayoutOrder: async (userId: string, poolId: string): Promise<void> =>
    requireGroupPoolSuccess(await api.acceptGroupPoolPayoutOrder(userId, poolId), "accept payout order"),

  relockGroupPoolReserve: async (userId: string, poolId: string, amount: number): Promise<RelockGroupPoolReserveResult> =>
    requireGroupPoolData(await api.relockGroupPoolReserve(userId, poolId, amount), "relock group-pool reserve"),

  getMyGroupPoolDebts: async (userId: string): Promise<MyGroupPoolDebts> =>
    requireGroupPoolData(await api.getMyGroupPoolDebts(userId), "load group-pool debt"),
  getMyGroupPoolDebtItems: async (userId: string): Promise<GroupPoolDebt[]> =>
    (await groupPoolService.getMyGroupPoolDebts(userId)).debts,

  repayMyGroupPoolDebt: async (userId: string, poolId?: string): Promise<RepayGroupPoolDebtResult> =>
    requireGroupPoolData(await api.repayMyGroupPoolDebt(userId, poolId), "repay group-pool debt"),

  getGroupPoolTransparency: async (userId: string, poolId: string): Promise<GroupPoolTransparency> =>
    requireGroupPoolData(await api.getGroupPoolTransparency(userId, poolId), "load group-pool transparency"),

  getGroupPoolSwaps: async (userId: string, poolId: string): Promise<GroupPoolSwap[]> =>
    requireGroupPoolData(await api.getGroupPoolSwaps(userId, poolId), "load group-pool swaps"),

  proposeGroupPoolSwap: async (userId: string, poolId: string, cycleA: number, cycleB: number): Promise<GroupPoolSwap> =>
    requireGroupPoolData(await api.proposeGroupPoolSwap(userId, poolId, cycleA, cycleB), "propose group-pool swap"),

  acceptGroupPoolSwap: async (userId: string, swapId: string): Promise<{ status: "PENDING" | "ACCEPTED" }> =>
    requireGroupPoolData(await api.acceptGroupPoolSwap(userId, swapId), "accept group-pool swap"),

  declineGroupPoolSwap: async (userId: string, swapId: string): Promise<{ status: "REJECTED" }> =>
    requireGroupPoolData(await api.declineGroupPoolSwap(userId, swapId), "decline group-pool swap"),

  cancelGroupPoolSwap: async (userId: string, swapId: string): Promise<void> =>
    requireGroupPoolSuccess(await api.cancelGroupPoolSwap(userId, swapId), "cancel group-pool swap"),

  getModeratorApplicationStatus: async (userId: string): Promise<ModeratorApplicationStatus> =>
    requireGroupPoolData(await api.getModeratorApplicationStatus(userId), "load moderator application status"),

  getModeratedGroupPools: async (userId: string): Promise<ModeratedGroupPoolOverview[]> =>
    requireGroupPoolData(await api.getModeratedGroupPools(userId), "load moderated group pools"),

  getModeratorEarnings: async (userId: string): Promise<ModeratorEarningsOverview> =>
    requireGroupPoolData(await api.getModeratorEarnings(userId), "load moderator earnings"),
};
