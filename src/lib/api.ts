import { isDevBypassEnabled } from "@/lib/dev";

const configuredApiBase = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");
const serverApiBase = configuredApiBase.endsWith("/api/v1") ? configuredApiBase : `${configuredApiBase}/api/v1`;
const API_BASE = typeof window === "undefined" ? serverApiBase : "/api/backend";

let authTokenGetter: (() => Promise<string | null>) | null = null;
/** Local dev bypass user id (NEXT_PUBLIC_DEV_USERID), or null unless the dev bypass is active. */
export function devBypassUserId(): string | null {
  return isDevBypassEnabled() ? process.env.NEXT_PUBLIC_DEV_USERID || null : null;
}

// Default to the dev user so requests made before AuthTokenProvider's effect runs still carry an id.
let apiUserIdGetter: (() => string | null) | null = devBypassUserId;

export function setAuthTokenGetter(getter: () => Promise<string | null>) {
  authTokenGetter = getter;
}
export function getApiAuthToken() {
  return authTokenGetter?.() ?? Promise.resolve(null);
}
export function setApiUserIdGetter(getter: () => string | null) {
  apiUserIdGetter = getter;
}
/** Restores the default user id getter (the dev bypass user, or none). */
export function resetApiUserIdGetter() {
  apiUserIdGetter = devBypassUserId;
}

function resolveUserId(userId: string) {
  return apiUserIdGetter?.() || userId;
}

export function getApiUserId(fallback?: string | null): string | null {
  return apiUserIdGetter?.() || fallback || null;
}

export class ApiError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = authTokenGetter ? await authTokenGetter() : null;
  // FormData bodies need the browser to set the multipart boundary itself
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const details = body.details ?? body.errors;
    const message = body.message || body.error || `API error ${res.status}`;
    throw new ApiError(details ? `${message}: ${typeof details === "string" ? details : JSON.stringify(details)}` : message, body.error);
  }

  return res.json();
}

export interface BackendEnvelope<T> {
  success: boolean;
  data: T;
  error?: string;
  message?: string;
}

// ── User ──────────────────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  email: string | null;
  username: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  tier: string;
  status: string;
  photoUrl: string | null;
  walletAddress: string | null;
  dateOfBirth: string | null;
  address: { street?: string; city?: string; state?: string; country?: string; postalCode?: string } | null;
  kyc: { level: string; status: string; submittedAt: string; verifiedAt?: string; expiresAt?: string; rejectionReason?: string } | null;
  stats: UserStats | null;
  maxPersonalInstruments: number;
  maxPoolInstruments: number;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface UpdateProfilePhotoResponse {
  success: boolean;
  message?: string;
  photoUrl: string;
  user?: unknown;
  error?: string;
}

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
export type ReputationTier = "RESTRICTED" | "STARTER" | "TRUSTED" | "GOLD_TRUST" | "ELITE";

export interface UserStats {
  id: string;
  userId: string;

  // Financial totals
  totalContributions: number;
  totalPayouts: number;
  totalAmountSaved: number;
  totalAmountEarned: number;

  // Contribution behavior
  successfulContributions: number;
  failedContributions: number;
  missedContributions: number;
  onTimeContributions: number;
  lateContributions: number;
  earlyContributions: number;
  totalLateDays: number;
  currentStreak: number;
  longestStreak: number;

  // Pool performance
  poolsJoined: number;
  poolsCompleted: number;
  poolsDefaulted: number;

  // Savings performance
  personalInstrumentsActive: number;
  personalInstrumentsCompleted: number;
  personalGoalsAchieved: number;

  // Social trust
  followersCount: number;
  followingCount: number;
  positiveReviews: number;
  negativeReviews: number;
  disputeCount: number;
  resolvedDisputes: number;
  referralCount: number;

  // Reputation sub-scores (0–1000)
  contributionScore: number;
  punctualityScore: number;
  completionScore: number;
  longevityScore: number;
  trustScore: number;
  walletScore: number;
  verificationScore: number;

  // Final trust engine
  reputationScore: number;
  reliabilityScore: number; // percentage 0–100
  completionRate: number; // percentage 0–100
  riskLevel: RiskLevel;
  reputationTier: ReputationTier;

  // Activity (ISO date strings)
  totalActiveDays: number;
  lastContributionAt: string | null;
  lastPayoutAt: string | null;
  lastActivityAt: string;

  // System
  scoreLastCalculatedAt: string | null;
  updatedAt: string;
}

export interface GetUserStatsResponse {
  success: boolean;
  message: string;
  data?: UserStats;
  error?: string;
}

export interface UserReferral {
  referralCode: string;
  referralCount: number;
  referralReputationScore: number;
  referralLink: string;
}

export interface GetUserReferralResponse {
  success: boolean;
  message?: string;
  data?: UserReferral;
  error?: string;
}

export type ReferralMilestone = "SIGNUP" | "KYC_COMPLETED";

export interface ReferralHistoryItem {
  username: string;
  photoUrl: string | null;
  joinedAt: string;
  kycVerified: boolean;
  events: Array<{ eventType: ReferralMilestone; points: number; createdAt: string }>;
  pointsEarned: number;
}

export interface ReferralHistory {
  referrals: ReferralHistoryItem[];
  total: number;
  page: number;
  limit: number;
}

export interface GetReferralHistoryResponse {
  success: boolean;
  message?: string;
  data?: ReferralHistory;
  error?: string;
}

export interface UserCheckingAccount {
  availableBalance: number;
  lockedBalance: number;
  amountOwedBalance: number;
}

export interface CheckingAccountResponse {
  success: boolean;
  message?: string;
  checkingAccount: UserCheckingAccount;
  error?: string;
}

// ── Pools ─────────────────────────────────────────────────────────────────────

export interface DiscoverPoolTemplate {
  contributionAmount: number;
  description: string;
  frequency: string;
  id: string;
  maxMembers: number;
  name: string;
  tier: string;
}

export interface DiscoverPool {
  contributionAmount: number;
  currentMemberCount: number;
  frequency: string;
  id: string;
  nextContributionDue: string | null;
  payoutAmount: number;
  spotsRemaining: number;
  startDate: string;
  status: string;
  template: DiscoverPoolTemplate;
  totalCycles: number;
}

export interface UserPoolMembership {
  membershipId: string;
  memberStatus: string;
  memberRole: string;
  totalContributed: number;
  totalReceived: number;
  joinedAt: string;
  pool: {
    id: string;
    status: string;
    currentCycle: number;
    totalCycles: number;
    contributionAmount: number;
    payoutAmount: number;
    frequency: string;
    currentMemberCount: number;
    maxMembers: number;
    nextContributionDue: string | null;
    template: { name: string; tier: string; description: string };
  };
}

// ── Pools: Active tab ────────────────────────────────────────────────────────

export interface PoolMemberRef {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
}

export interface ActivePoolListItem {
  id: string;
  status: string;
  currentCycle: number;
  totalCycles: number;
  contributionAmount: number;
  nextContributionDue: string | null;
  contributionStatus: string;
  template: { name: string; tier: string };
}

export interface ActivePoolPayoutEntry {
  cycleNumber: number;
  user: PoolMemberRef;
  amount: number;
  completed: boolean;
  projected: boolean;
}

/** One contribution due from one member on one day of the pool schedule. */
export interface ActivePoolContributionEntry {
  cycleNumber: number;
  dayNumber: number;
  dueDate: string | null;
  user: PoolMemberRef;
  amount: number;
  cycleStatus: string;
  completed: boolean;
  isMine: boolean;
  prepaid: boolean;
}

export interface UserRecentContribution {
  id: string;
  poolId: string;
  poolName: string;
  cycleNumber: number;
  amount: number;
  status: string;
  completed: boolean;
}

export interface ActivePoolDetails {
  id: string;
  nickname: string;
  tier: string;
  status: string;
  healthLabel: "ON_TRACK" | "AT_RISK";
  currentCycle: number;
  totalCycles: number;
  daysLeftInCycle: number | null;
  cyclePot: { currency: string; amount: number };
  contributedCount: number;
  totalMembers: number;
  // Exact shape of the backend's `_deriveMemberContributionStates` helper is not
  // documented — render defensively (Array.isArray + optional chaining) rather
  // than assuming field names.
  members: Record<string, unknown>[];
  myContribution: { amount: number; isEarly: boolean; status: string; paidThisCycle: boolean } | null;
  payoutTimeline: ActivePoolPayoutEntry[];
  contributionTimeline: ActivePoolContributionEntry[];
}

// ── Pools: Joined tab ────────────────────────────────────────────────────────

export interface JoinedPoolTemplate {
  id: string;
  name: string;
  tier: string;
  contributionAmount: number;
  frequency: string;
  maxMembers: number;
  description: string;
}

export interface JoinedPoolListItem {
  id: string;
  status: string;
  currentMemberCount: number;
  spotsRemaining: number;
  contributionAmount: number;
  payoutAmount: number;
  frequency: string;
  totalCycles: number;
  template: JoinedPoolTemplate;
}

export interface JoinedPoolDetails {
  id: string;
  status: string;
  currentMemberCount: number;
  spotsRemaining: number;
  contributionAmount: number;
  payoutAmount: number;
  frequency: string;
  totalCycles: number;
  /** Days between payouts (1 = daily, 7 = weekly); absent on older backends. */
  payoutIntervalDays?: number;
  startDate: string | null;
  nextContributionDue: string | null;
  joinedAt: string;
  memberStatus: string;
  template: JoinedPoolTemplate & { joiningFee: number };
}

// ── Pools: Discover tab ──────────────────────────────────────────────────────

export interface AvailablePoolTemplate {
  id: string;
  name: string;
  tier: string;
  contributionAmount: number;
  joinAmount: number;
  joiningFee: number;
  frequency: string;
  maxMembers: number;
  description: string;
}

export interface AvailablePoolDetails {
  id: string;
  status: string;
  currentMemberCount: number;
  spotsRemaining: number;
  contributionAmount: number;
  payoutAmount: number;
  joinAmount: number;
  /** Refundable part of joinAmount, held as cover for missed contributions; absent on older backends. */
  securityReserve?: number;
  /** Non-refundable part of joinAmount; absent on older backends. */
  joiningFee?: number;
  /** Days between payouts (1 = daily, 7 = weekly); absent on older backends. */
  payoutIntervalDays?: number;
  frequency: string;
  totalCycles: number;
  startDate: string | null;
  nextContributionDue: string | null;
  template: AvailablePoolTemplate;
}

export interface PoolDetailsEnvelope<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ── Savings ───────────────────────────────────────────────────────────────────

export type InstrumentType = "AUTOSAVE" | "TIMELOCK_VAULT" | "FLEXIBLE_SAVINGS" | "TARGET_FUND";
export type InstrumentStatus = "INACTIVE" | "ACTIVE" | "COMPLETED" | "CANCELLED" | "FROZEN" | "DEFAULTED" | "PAUSED" | "ARCHIVED";

export interface SavingsGoal {
  id: string;
  name: string;
  type: InstrumentType;
  status: InstrumentStatus;
  balance: number;
  target: number;
  dueDays: number | null;
  createdAt: string;
  updatedAt: string;
}

// ── KYC ───────────────────────────────────────────────────────────────────────

export interface KycStatus {
  status: "NOT_SUBMITTED" | "PENDING" | "UNDER_REVIEW" | "VERIFIED" | "REJECTED" | "EXPIRED";
  level?: string;
  sessionId?: string | null;
  submittedAt: string;
  verifiedAt?: string;
  expiresAt?: string;
  rejectionReason?: string;
}

export interface KycSession {
  session_id: string;
  session_token: string;
  session_kind: string;
  session_number: string;
  url: string;
  status: string;
}

// ── Funding Sources ───────────────────────────────────────────────────────────

export type FundingSourceNetwork = "MTN" | "TELECEL" | "AIRTELTIGO";

export interface FundingSourceIdentifier {
  networkId: FundingSourceNetwork;
  phoneNumber: string;
}

export interface FundingSource extends FundingSourceIdentifier {
  active: boolean;
}

export interface FundingSourcesEnvelope {
  success: boolean;
  message: string;
  data?: FundingSource[];
  error?: string;
}

// ── Mobile Money Payments ─────────────────────────────────────────────────────

export type MomoChargeStatus = "send_otp" | "pay_offline" | "pending" | "success" | "failed";

export interface MomoChargeResult {
  reference: string;
  status: MomoChargeStatus;
  display_text?: string;
  message?: string;
}

export interface MomoChargeStatusResult {
  reference: string;
  status: MomoChargeStatus;
  display_text?: string;
  credited: boolean;
}

export type GroupPoolStatus = "FORMING" | "ACTIVE" | "COMPLETED" | "CANCELLED" | "DISPUTED" | "ARCHIVED" | "PAUSED";
export type GroupPoolJoinRequestStatus = "PENDING" | "APPROVED" | "AWAITING_FUNDS" | "JOINED" | "REJECTED" | "CANCELLED" | "EXPIRED";
export type GroupPoolPayoutOrderType = "RANDOM" | "SENIORITY" | "MANUAL";
export type GroupPoolSwapStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED" | "CANCELLED";
export type GroupPoolDebtCreditor = "BOND" | "MODERATOR";
export type ModeratorDocumentKind = "BUSINESS_REGISTRATION" | "PROOF_OF_ADDRESS" | "REFERENCE_LETTER";
export type ModeratorApplicationState = "NONE" | "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED" | "REVOKED";
export type ModeratorEligibilityFailure =
  | "USER_NOT_FOUND"
  | "KYC_REQUIRED"
  | "OUTSTANDING_DEBT"
  | "OUTSTANDING_GROUP_DEBT"
  | "REPUTATION_TOO_LOW"
  | "ACCOUNT_TOO_NEW"
  | "NOT_ENOUGH_COMPLETED_POOLS"
  | "CONTRIBUTION_SCORE_TOO_LOW"
  | "RELIABILITY_SCORE_TOO_LOW"
  | "TRUST_SCORE_TOO_LOW"
  | "COMPLETION_SCORE_TOO_LOW"
  | "NOT_ENOUGH_ACTIVE_DAYS";

export interface ModeratorEligibilitySnapshot {
  kycStatus: string;
  amountOwedBalance: number;
  groupDebtOutstanding: number;
  reputationScore: number;
  accountAgeDays: number;
  completedPools: number;
  stats: Record<string, number>;
  required: Record<string, number>;
}

export interface ModeratorApplicationStatus {
  status: ModeratorApplicationState;
  appliedAt: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
  documents: Array<{
    kind: ModeratorDocumentKind;
    originalName: string | null;
    mimeType: string;
    bytes: number;
    uploadedAt: string;
  }>;
  requiredDocuments: Array<{ kind: ModeratorDocumentKind; field: string; label: string }>;
  maxConcurrentModeratedPools: number | null;
  applicationsOpen: boolean;
  canApply: boolean;
  eligibility: {
    eligible: boolean;
    failures: Array<{ code: ModeratorEligibilityFailure; message: string }>;
    snapshot: ModeratorEligibilitySnapshot | null;
  } | null;
}

export interface ModeratedGroupPoolOverview {
  id: string;
  name: string | null;
  status: GroupPoolStatus;
  currentCycle: number;
  totalCycles: number;
  contributionAmount: number;
  payoutAmount: number;
  currentMemberCount: number;
  maxMembers: number;
  nextPayoutDate: string | null;
  formingDeadline: string | null;
  createdAt: string;
  inviteCode: string | null;
  pendingRequestCount: number;
  bond: { status: "LOCKED" | "DEPLETED" | "RELEASED"; remaining: number } | null;
}

export interface ModeratorEarningsOverview {
  totalFeeShare: number;
  totalBondLocked: number;
  totalOwedToMe: number;
  pools: Array<{
    poolId: string;
    name: string | null;
    status: GroupPoolStatus;
    feeShare: number;
    bond: { status: "LOCKED" | "DEPLETED" | "RELEASED"; remaining: number; drawnTotal: number; repaidTotal: number } | null;
    owedToMe: number;
  }>;
}

export interface GroupPoolEnvelope<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface GroupPoolPreview {
  id: string;
  name: string | null;
  description: string | null;
  rulesText: string | null;
  status: GroupPoolStatus;
  moderator: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    photoUrl: string | null;
    stats: { reputationScore: number | null; reputationTier: string | null; poolsModerated: number } | null;
  } | null;
  contributionAmount: number;
  payoutIntervalDays: number;
  payoutFrequencyLabel: string;
  grossPayoutAmount: number;
  payoutAmount: number;
  managementFeePercent: number;
  totalCycles: number;
  maxMembers: number;
  currentMemberCount: number;
  spotsRemaining: number;
  joinAmount: number;
  securityReserve: number;
  joiningFee: number;
  payoutOrderType: GroupPoolPayoutOrderType;
  manualOrder: Array<{
    position: number;
    user: { username: string; firstName: string; lastName: string; photoUrl: string | null };
  }>;
  latePenaltyRate: number;
  contributionLifelines: number;
  bond: { amount: number; totalPoolValue: number; coveragePercent: number; coverageMemberDays: number };
  debtVisibilityNotice: string;
  myRequest: { id: string; status: GroupPoolJoinRequestStatus; createdAt: string; expiresAt: string | null } | null;
}

export interface GroupPoolJoinRequestInput {
  code: string;
  debtVisibilityConsent: true;
  autoChargeConsent: boolean;
  acceptPayoutOrder?: boolean;
  note?: string;
}

export interface GroupPoolJoinRequest {
  id: string;
  poolId: string;
  userId: string;
  status: GroupPoolJoinRequestStatus;
  inviteCode: string | null;
  consentAt: string;
  orderAcceptedAt: string | null;
  autoChargeConsent: boolean | null;
  note: string | null;
  expiresAt: string | null;
  decidedBy: string | null;
  decidedByAdmin: boolean;
  decidedAt: string | null;
  decisionReason: string | null;
  createdAt: string;
  updatedAt: string;
  pool?: {
    id: string;
    name: string | null;
    contributionAmount: number;
    payoutIntervalDays: number;
    joinAmount: number;
  };
}

export interface GroupPoolDebt {
  id: string;
  poolId: string;
  debtorUserId: string;
  creditor: GroupPoolDebtCreditor;
  principal: number;
  repaid: number;
  outstanding: number;
  daysMissed: number;
  writtenOff: number | null;
  createdAt: string;
  updatedAt: string;
  pool: { id: string; name: string | null; status: GroupPoolStatus };
}

export interface MyGroupPoolDebts {
  totalOutstanding: number;
  debts: GroupPoolDebt[];
}

export interface RepayGroupPoolDebtResult {
  repaid: number;
  remainingOutstanding: number;
}

export interface RelockGroupPoolReserveResult {
  securityReserve: number;
  contributionLifeline: number;
  lifelinesRestored: number;
}

export interface GroupPoolTransparency {
  poolId: string;
  name: string | null;
  status: GroupPoolStatus;
  pausedAt: string | null;
  pauseReason: string | null;
  bond: {
    total: number;
    remaining: number;
    coveragePercent: number;
    totalPoolValue: number;
    status: "LOCKED" | "DEPLETED" | "RELEASED";
  } | null;
  uncovered: { days: number; amount: number };
  debts: Array<{
    name: string;
    photoUrl: string | null;
    isMe: boolean;
    amountOwed: number;
    daysMissed: number;
    amountRepaid: number;
  }>;
  payoutTimeline: Array<{
    cycleNumber: number;
    recipient: string;
    photoUrl: string | null;
    isMe: boolean;
    expectedPayoutDate: string | null;
    status: "PENDING" | "COMPLETED" | "FAILED" | "HOLD";
  }>;
}

export interface GroupPoolSwap {
  id: string;
  poolId: string;
  proposedBy: string;
  cycleA: number;
  cycleB: number;
  userA: string;
  userB: string;
  acceptedAAt: string | null;
  acceptedBAt: string | null;
  status: GroupPoolSwapStatus;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

async function groupPoolFetch<T>(path: string, options?: RequestInit): Promise<GroupPoolEnvelope<T>> {
  const result = await apiFetch<GroupPoolEnvelope<T>>(path, options);
  if (!result.success) {
    throw new ApiError(result.message || result.error || "Group pool request failed", result.error);
  }
  return result;
}

// ── API Methods ───────────────────────────────────────────────────────────────

export const api = {
  // User
  registerUser: (data: {
    phoneNumber: string;
    createdUserId: string;
    createdSessionId: string;
    email?: string;
  }) =>
    apiFetch<{ success: boolean; message?: string; error?: string; user?: { id?: string } }>("/registerUser", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  loginUser: (phoneNumber: string) =>
    apiFetch<{
      success: boolean;
      message?: string;
      error?: string;
      suggestion?: string;
      user?: {
        id: string;
        phoneNumber: string;
        email: string | null;
        firstName: string;
        lastName: string;
        username: string;
        walletAddress: string | null;
        status: string;
        tier: string;
        maxPersonalInstruments: number;
        maxPoolInstruments: number;
        createdAt: string;
        lastLoginAt: string;
      };
    }>("/loginUser", {
      method: "POST",
      body: JSON.stringify({ phoneNumber }),
    }),

  getUserProfile: (userId: string) =>
    apiFetch<BackendEnvelope<UserProfile>>(`/getUserProfile/${resolveUserId(userId)}`),

  getUserStats: (userId: string) =>
    apiFetch<GetUserStatsResponse>(`/getUserStats/${resolveUserId(userId)}`),

  getUserReferral: (userId: string) =>
    apiFetch<GetUserReferralResponse>(`/userReferral/${resolveUserId(userId)}`),
  getReferralHistory: (userId: string, page = 1, limit = 20) => {
    const query = new URLSearchParams({ page: String(page), limit: String(limit) });
    return apiFetch<GetReferralHistoryResponse>(
      `/users/${encodeURIComponent(resolveUserId(userId))}/referrals?${query.toString()}`,
    );
  },


  getUserCheckingAccount: (userId: string) =>
    apiFetch<CheckingAccountResponse>(`/getUserCheckingAccount/${resolveUserId(userId)}`),

  updateProfile: (userId: string, data: Partial<Pick<UserProfile, "username" | "firstName" | "lastName" | "email" | "dateOfBirth">>) =>
    apiFetch<{ success: boolean; message?: string; user?: UserProfile; error?: string }>("/updateProfile", {
      method: "PATCH",
      body: JSON.stringify({ userId: resolveUserId(userId), ...data }),
    }),

  signUpUserProfileUpdate: (userId: string, data: Record<string, string>) =>
    apiFetch<BackendEnvelope<UserProfile>>("/signUpUserProfileUpdate", {
      method: "PATCH",
      body: JSON.stringify({ userId: resolveUserId(userId), ...data }),
    }),

  updateUserProfilePhoto: (userId: string, photo: Blob, filename: string) => {
    const form = new FormData();
    form.append("photo", photo, filename);
    return apiFetch<UpdateProfilePhotoResponse>(`/updateUserProfilePhoto/${resolveUserId(userId)}`, {
      method: "PUT",
      body: form,
    });
  },

  // Pools
  discoverPools: (userId: string) =>
    apiFetch<BackendEnvelope<DiscoverPool[]>>(`/getUserAvailablePoolsList/${resolveUserId(userId)}`),

  joinPool: (userId: string, poolId: string) =>
    apiFetch<BackendEnvelope<void>>(`/joinPool/${resolveUserId(userId)}/${poolId}`, { method: "POST" }),

  getUserPools: (userId: string) =>
    apiFetch<BackendEnvelope<UserPoolMembership[]>>(`/getUserPools/${resolveUserId(userId)}`),

  getPoolDetails: (poolId: string) =>
    apiFetch<BackendEnvelope<Record<string, unknown>>>(`/${poolId}/details`),

  getActivePools: (userId: string) =>
    apiFetch<BackendEnvelope<ActivePoolListItem[]>>(`/getUserActivePoolList/${resolveUserId(userId)}`),

  getActivePoolDetails: (userId: string, poolId: string) =>
    apiFetch<PoolDetailsEnvelope<ActivePoolDetails>>(`/${poolId}/activePoolDetails/${resolveUserId(userId)}`),

  getJoinedPools: (userId: string) =>
    apiFetch<BackendEnvelope<JoinedPoolListItem[]>>(`/getUserJoinedPoolsList/${resolveUserId(userId)}`),

  getRecentContributions: (userId: string) =>
    apiFetch<BackendEnvelope<UserRecentContribution[]>>(`/getUserRecentContributions/${resolveUserId(userId)}`),

  getJoinedPoolDetails: (userId: string, poolId: string) =>
    apiFetch<PoolDetailsEnvelope<JoinedPoolDetails>>(`/${poolId}/joinedPoolDetails/${resolveUserId(userId)}`),

  getAvailablePoolDetails: (userId: string, poolId: string) =>
    apiFetch<PoolDetailsEnvelope<AvailablePoolDetails>>(`/${poolId}/availablePoolDetails/${resolveUserId(userId)}`),

  // Group pools — member routes (backend group-pool.routes.ts).
  previewGroupPool: (userId: string, code: string) => {
    const query = new URLSearchParams({ code });
    return groupPoolFetch<GroupPoolPreview>(
      `/groupPools/preview/${encodeURIComponent(resolveUserId(userId))}?${query.toString()}`,
    );
  },

  requestToJoinGroupPool: (userId: string, input: GroupPoolJoinRequestInput) =>
    groupPoolFetch<GroupPoolJoinRequest>(
      `/groupPools/requests/${encodeURIComponent(resolveUserId(userId))}`,
      { method: "POST", body: JSON.stringify(input) },
    ),

  getMyGroupPoolJoinRequests: (userId: string) =>
    groupPoolFetch<GroupPoolJoinRequest[]>(
      `/groupPools/myRequests/${encodeURIComponent(resolveUserId(userId))}`,
    ),

  cancelGroupPoolJoinRequest: (userId: string, requestId: string) =>
    groupPoolFetch<never>(
      `/groupPools/requests/${encodeURIComponent(requestId)}/cancel/${encodeURIComponent(resolveUserId(userId))}`,
      { method: "POST" },
    ),

  completeGroupPoolJoin: (userId: string, requestId: string) =>
    groupPoolFetch<{ status: "JOINED" }>(
      `/groupPools/requests/${encodeURIComponent(requestId)}/completeJoin/${encodeURIComponent(resolveUserId(userId))}`,
      { method: "POST" },
    ),

  acceptGroupPoolPayoutOrder: (userId: string, poolId: string) =>
    groupPoolFetch<never>(
      `/groupPools/${encodeURIComponent(poolId)}/order/accept/${encodeURIComponent(resolveUserId(userId))}`,
      { method: "POST" },
    ),

  relockGroupPoolReserve: (userId: string, poolId: string, amount: number) =>
    groupPoolFetch<RelockGroupPoolReserveResult>(
      `/groupPools/${encodeURIComponent(poolId)}/reserve/relock/${encodeURIComponent(resolveUserId(userId))}`,
      { method: "POST", body: JSON.stringify({ amount }) },
    ),

  getMyGroupPoolDebts: (userId: string) =>
    groupPoolFetch<MyGroupPoolDebts>(
      `/groupPools/myDebts/${encodeURIComponent(resolveUserId(userId))}`,
    ),

  repayMyGroupPoolDebt: (userId: string, poolId?: string) =>
    groupPoolFetch<RepayGroupPoolDebtResult>(
      `/groupPools/debts/repay/${encodeURIComponent(resolveUserId(userId))}`,
      { method: "POST", body: JSON.stringify(poolId ? { poolId } : {}) },
    ),

  getGroupPoolTransparency: (userId: string, poolId: string) =>
    groupPoolFetch<GroupPoolTransparency>(
      `/groupPools/${encodeURIComponent(poolId)}/transparency/${encodeURIComponent(resolveUserId(userId))}`,
    ),

  getGroupPoolSwaps: (userId: string, poolId: string) =>
    groupPoolFetch<GroupPoolSwap[]>(
      `/groupPools/${encodeURIComponent(poolId)}/swaps/${encodeURIComponent(resolveUserId(userId))}`,
    ),

  proposeGroupPoolSwap: (userId: string, poolId: string, cycleA: number, cycleB: number) =>
    groupPoolFetch<GroupPoolSwap>(
      `/groupPools/${encodeURIComponent(poolId)}/swaps/propose/${encodeURIComponent(resolveUserId(userId))}`,
      { method: "POST", body: JSON.stringify({ cycleA, cycleB }) },
    ),

  acceptGroupPoolSwap: (userId: string, swapId: string) =>
    groupPoolFetch<{ status: "PENDING" | "ACCEPTED" }>(
      `/groupPools/swaps/${encodeURIComponent(swapId)}/accept/${encodeURIComponent(resolveUserId(userId))}`,
      { method: "POST" },
    ),

  declineGroupPoolSwap: (userId: string, swapId: string) =>
    groupPoolFetch<{ status: "REJECTED" }>(
      `/groupPools/swaps/${encodeURIComponent(swapId)}/decline/${encodeURIComponent(resolveUserId(userId))}`,
      { method: "POST" },
    ),

  cancelGroupPoolSwap: (userId: string, swapId: string) =>
    groupPoolFetch<never>(
      `/groupPools/swaps/${encodeURIComponent(swapId)}/cancel/${encodeURIComponent(resolveUserId(userId))}`,
      { method: "POST" },
    ),
  // Moderator reads. Keep UI wiring gated until backend identity enforcement is confirmed.
  getModeratorApplicationStatus: (userId: string) =>
    groupPoolFetch<ModeratorApplicationStatus>(
      `/moderator/status/${encodeURIComponent(resolveUserId(userId))}`,
    ),

  getModeratedGroupPools: (userId: string) =>
    groupPoolFetch<ModeratedGroupPoolOverview[]>(
      `/groupPools/moderated/${encodeURIComponent(resolveUserId(userId))}`,
    ),

  getModeratorEarnings: (userId: string) =>
    groupPoolFetch<ModeratorEarningsOverview>(
      `/groupPools/earnings/${encodeURIComponent(resolveUserId(userId))}`,
    ),

  // Savings - Personal Instruments
  getSavingsInstruments: (userId: string) =>
    apiFetch<BackendEnvelope<Record<string, unknown>[]>>(`/getAllUserPersonalSavingsInstruments/${resolveUserId(userId)}`),

  getSavingsInstrumentById: (userId: string, instrumentId: string) =>
    apiFetch<BackendEnvelope<Record<string, unknown>>>(`/getPersonalSavingsInstrument/${resolveUserId(userId)}/${instrumentId}`),

  getAutoSaveInstrument: (userId: string) =>
    apiFetch<BackendEnvelope<Record<string, unknown>>>(`/getUserAutoSaveInstrument/${resolveUserId(userId)}`),

  getTimeLockInstrument: (userId: string) =>
    apiFetch<BackendEnvelope<Record<string, unknown>>>(`/getUserTimeLockInstrument/${resolveUserId(userId)}`),

  getFlexibleSavingsInstrument: (userId: string) =>
    apiFetch<BackendEnvelope<Record<string, unknown>>>(`/getUserFlexibleSavingsInstrument/${resolveUserId(userId)}`),

  getTargetFundInstrument: (userId: string) =>
    apiFetch<BackendEnvelope<Record<string, unknown>>>(`/getUserTargetFundInstrument/${resolveUserId(userId)}`),

  activateAutoSave: (userId: string, instrumentId: string, data: Record<string, unknown>) =>
    apiFetch<BackendEnvelope<Record<string, unknown>>>(`/activateAutoSaveInstrument/${resolveUserId(userId)}/${instrumentId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  activateTimeLock: (userId: string, instrumentId: string, data: Record<string, unknown>) =>
    apiFetch<BackendEnvelope<Record<string, unknown>>>(`/activateTimeLockInstrument/${resolveUserId(userId)}/${instrumentId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  activateFlexibleSavings: (userId: string, instrumentId: string, data: Record<string, unknown>) =>
    apiFetch<BackendEnvelope<Record<string, unknown>>>(`/activateFlexibleSavingsInstrument/${resolveUserId(userId)}/${instrumentId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  activateTargetFund: (userId: string, instrumentId: string, data: Record<string, unknown>) =>
    apiFetch<BackendEnvelope<Record<string, unknown>>>(`/activateTargetFundInstrument/${resolveUserId(userId)}/${instrumentId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  // Payments
  mobileMoneyPayment: (data: {
    amount: number;
    email: string;
    mobile_money: { phone: string; provider: string };
    currency?: string;
    metadata?: Record<string, unknown>;
  }) =>
    apiFetch<BackendEnvelope<MomoChargeResult>>("/mobileMoneyPayment", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  submitMomoOtp: (data: { otp: string; reference: string; userId: string }) =>
    apiFetch<BackendEnvelope<MomoChargeResult>>("/mobileMoneyPayment/submit-otp", {
      method: "POST",
      body: JSON.stringify({ ...data, userId: resolveUserId(data.userId) }),
    }),

  getMomoChargeStatus: (reference: string, userId: string) =>
    apiFetch<BackendEnvelope<MomoChargeStatusResult>>(
      `/mobileMoneyPayment/${encodeURIComponent(reference)}/status?userId=${encodeURIComponent(resolveUserId(userId))}`
    ),

  // Pool Contributions
  contributeToPool: (userId: string, poolId: string, amount: number) =>
    apiFetch<BackendEnvelope<Record<string, unknown>>>(`/${resolveUserId(userId)}/${poolId}/contribute`, {
      method: "POST",
      body: JSON.stringify({ amount }),
    }),

  // KYC
  getKycStatus: (userId: string) =>
    apiFetch<BackendEnvelope<KycStatus>>(`/kyc/status/${resolveUserId(userId)}`),

  createKycSession: (userId: string, options?: {
    callback?: string;
    callback_method?: "initiator" | "completer" | "both";
    metadata?: Record<string, unknown>;
    language?: string;
  }) =>
    apiFetch<BackendEnvelope<KycSession>>("/kyc/session", {
      method: "POST",
      body: JSON.stringify({ userId: resolveUserId(userId), ...options }),
    }),

  // Funding Sources
  getFundingSources: (userId: string) =>
    apiFetch<FundingSourcesEnvelope>(`/getUserFundingSources/${resolveUserId(userId)}`),

  addFundingSource: (userId: string, fundingSource: FundingSourceIdentifier) =>
    apiFetch<FundingSourcesEnvelope>("/addUserFundingSource", {
      method: "POST",
      body: JSON.stringify({ userId: resolveUserId(userId), ...fundingSource }),
    }),

  setActiveFundingSource: (userId: string, fundingSource: FundingSourceIdentifier) =>
    apiFetch<FundingSourcesEnvelope>("/SetUserFundingSourceActive", {
      method: "PATCH",
      body: JSON.stringify({ userId: resolveUserId(userId), ...fundingSource }),
    }),

  removeFundingSource: (userId: string, fundingSource: FundingSourceIdentifier) =>
    apiFetch<FundingSourcesEnvelope>(`/removeFundingSource/${resolveUserId(userId)}`, {
      method: "DELETE",
      body: JSON.stringify({ userId: resolveUserId(userId), ...fundingSource }),
    }),
};
