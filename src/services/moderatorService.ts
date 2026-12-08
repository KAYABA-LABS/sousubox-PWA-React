"use client";

import { backendFetch } from "@/lib/backend-fetch";
import type { BackendEnvelope, GroupPoolJoinRequest, ModeratorApplicationStatus } from "@/lib/api";

export type PayoutOrderType = "RANDOM" | "SENIORITY" | "MANUAL";

/** Fields a moderator sends when creating a group pool. Late penalty and lifelines are platform-set. */
export interface GroupPoolDraft {
  name: string;
  description?: string;
  rulesText?: string;
  contributionAmount: number;
  maxMembers: number;
  payoutIntervalDays: number;
  payoutOrderType: PayoutOrderType;
  moderatorParticipates: boolean;
}

/** Join request as the moderator sees it, with the requester's public profile. */
export interface ModeratorJoinRequest extends GroupPoolJoinRequest {
  user: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    photoUrl: string | null;
    stats?: { reputationScore: number; reputationTier: string; poolsCompleted: number; poolsDefaulted: number } | null;
  } | null;
}

/** Returns the envelope's data, or throws when the backend sent none. */
function dataOf<T>(envelope: BackendEnvelope<T>, action: string): T {
  if (envelope.data === undefined || envelope.data === null) {
    throw new Error(`The server did not return data to ${action}`);
  }
  return envelope.data;
}

/** Moderator application: status, documents and eligibility for the current user. */
export const getModeratorApplication = async (userId: string): Promise<ModeratorApplicationStatus> =>
  dataOf(await backendFetch<BackendEnvelope<ModeratorApplicationStatus>>(`/moderator/status/${userId}`), "load your application");

/** Submits the application as multipart form data (motivation plus the three documents). */
export const submitModeratorApplication = async (userId: string, form: FormData): Promise<ModeratorApplicationStatus> =>
  dataOf(
    await backendFetch<BackendEnvelope<ModeratorApplicationStatus>>(`/moderator/apply/${userId}`, { method: "POST", body: form }),
    "submit your application",
  );

/** Creates a group pool under the moderator. The backend validates limits against the live policy. */
export const createGroupPool = async (userId: string, draft: GroupPoolDraft): Promise<{ id: string; inviteCode: string }> =>
  dataOf(
    await backendFetch<BackendEnvelope<{ id: string; inviteCode: string }>>(`/groupPools/create/${userId}`, {
      method: "POST",
      body: JSON.stringify(draft),
    }),
    "create the pool",
  );

/** Updates the editable fields of a forming pool. */
export const updateGroupPool = async (userId: string, poolId: string, patch: Partial<GroupPoolDraft>) =>
  backendFetch(`/groupPools/${poolId}/update/${userId}`, { method: "PUT", body: JSON.stringify(patch) });

/** Replaces the invite code; the old code stops working. */
export const regenerateInviteCode = async (userId: string, poolId: string): Promise<{ code: string }> =>
  dataOf(
    await backendFetch<BackendEnvelope<{ code: string }>>(`/groupPools/${poolId}/inviteCode/regenerate/${userId}`, { method: "POST" }),
    "regenerate the invite code",
  );

/** Join requests for one pool, optionally filtered by status. */
export const listJoinRequests = async (userId: string, poolId: string, status?: string): Promise<ModeratorJoinRequest[]> => {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const data = dataOf(
    await backendFetch<BackendEnvelope<ModeratorJoinRequest[]>>(`/groupPools/${poolId}/requests/${userId}${query}`),
    "load join requests",
  );
  return Array.isArray(data) ? data : [];
};

/** Membership record from the members endpoint. Status is ACTIVE for current members. */
export interface PoolMemberRecord {
  id: string;
  status: string;
  role: string;
  user: { id: string; username: string; firstName: string; lastName: string; photoUrl: string | null };
}

/** Active members of a pool, read from membership records (up to 100). */
export const listPoolMembers = async (poolId: string): Promise<PoolMemberRecord[]> => {
  const body = await backendFetch<{ success?: boolean; data?: PoolMemberRecord[] }>(`/${poolId}/members?limit=100`);
  const members = Array.isArray(body.data) ? body.data : [];
  return members.filter((member) => member.status === "ACTIVE");
};

/** Approves a join request; the requester is then asked to fund and complete the join. */
export const approveJoinRequest = (userId: string, requestId: string) =>
  backendFetch(`/groupPools/requests/${requestId}/approve/${userId}`, { method: "POST" });

/** Rejects a join request with an optional reason. */
export const rejectJoinRequest = (userId: string, requestId: string, reason?: string) =>
  backendFetch(`/groupPools/requests/${requestId}/reject/${userId}`, { method: "POST", body: JSON.stringify({ reason }) });

/** Removes a member from a pool with an optional reason. */
export const removeMember = (userId: string, poolId: string, memberUserId: string, reason?: string) =>
  backendFetch(`/groupPools/${poolId}/members/${memberUserId}/remove/${userId}`, { method: "POST", body: JSON.stringify({ reason }) });

/** Cancels a pool. The reason is required by the moderator screen. */
export const cancelGroupPool = (userId: string, poolId: string, reason: string) =>
  backendFetch(`/groupPools/${poolId}/cancel/${userId}`, { method: "POST", body: JSON.stringify({ reason }) });

/** Extends the forming deadline once. */
export const extendFormingDeadline = (userId: string, poolId: string) =>
  backendFetch(`/groupPools/${poolId}/extend/${userId}`, { method: "POST" });

/** Sets the manual payout order using member ids in turn order. */
export const setManualPayoutOrder = (userId: string, poolId: string, orderedUserIds: string[]) =>
  backendFetch(`/groupPools/${poolId}/order/${userId}`, { method: "PUT", body: JSON.stringify({ orderedUserIds }) });

/** Adds funds to the moderator bond; a paused pool resumes once the bond covers its missed days. */
export const topUpBond = (userId: string, poolId: string, amount: number) =>
  backendFetch(`/groupPools/${poolId}/bond/topUp/${userId}`, { method: "POST", body: JSON.stringify({ amount }) });

/** Proposes swapping the payout slots of two cycles; both members must accept. */
export const proposeSwap = (userId: string, poolId: string, cycleA: number, cycleB: number) =>
  backendFetch(`/groupPools/${poolId}/swaps/propose/${userId}`, { method: "POST", body: JSON.stringify({ cycleA, cycleB }) });

/** Cancels a swap proposal. */
export const cancelSwap = (userId: string, swapId: string) =>
  backendFetch(`/groupPools/swaps/${swapId}/cancel/${userId}`, { method: "POST" });
