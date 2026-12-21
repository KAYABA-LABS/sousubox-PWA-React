import { ApiError, getApiAuthToken } from "@/lib/api";

export interface SocialUser {
  id: string;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  photoUrl: string | null;
  tier: string | null;
  stats: {
    trustScore: number;
    followersCount: number;
    followingCount: number;
  } | null;
}

export interface SocialPagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

interface SocialEnvelope<T> {
  success: boolean;
  data?: T;
  pagination?: SocialPagination;
  message?: string;
  error?: string;
}

const API_PREFIX = "/api/backend";

async function socialRequest<T>(path: string, options: RequestInit = {}): Promise<SocialEnvelope<T>> {
  const token = await getApiAuthToken();
  const response = await fetch(`${API_PREFIX}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const body = (await response.json().catch(() => ({}))) as SocialEnvelope<T>;
  if (!response.ok) {
    throw new ApiError(body.message || body.error || `API error ${response.status}`, body.error);
  }
  if (!body.success) {
    throw new ApiError(body.message || body.error || "The social request could not be completed", body.error);
  }
  return body;
}

function requiredData<T>(body: SocialEnvelope<T>, description: string): T {
  if (body.data === undefined) {
    throw new ApiError(`Incomplete response while trying to load ${description}`, "INCOMPLETE_SOCIAL_RESPONSE");
  }
  return body.data;
}

function userPath(userId: string, relation: "followers" | "following" | "trust-circle") {
  return `/users/${encodeURIComponent(userId)}/${relation}`;
}

export async function getSuggestedUsers(userId: string, signal?: AbortSignal): Promise<SocialUser[]> {
  const query = new URLSearchParams({ userId, limit: "10" });
  const body = await socialRequest<SocialUser[]>(`/social/suggestions?${query.toString()}`, { signal });
  return requiredData(body, "suggested users");
}

export async function getFollowers(userId: string, page: number, signal?: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: "20" });
  const body = await socialRequest<SocialUser[]>(`${userPath(userId, "followers")}?${query.toString()}`, { signal });
  return { users: requiredData(body, "followers"), pagination: body.pagination };
}

export async function getFollowing(userId: string, page: number, signal?: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: "20" });
  const body = await socialRequest<SocialUser[]>(`${userPath(userId, "following")}?${query.toString()}`, { signal });
  return { users: requiredData(body, "following"), pagination: body.pagination };
}

export async function getTrustCircle(userId: string, signal?: AbortSignal): Promise<SocialUser[]> {
  const body = await socialRequest<SocialUser[]>(userPath(userId, "trust-circle"), { signal });
  return requiredData(body, "trust circle");
}

export async function followUser(followerId: string, followeeId: string): Promise<void> {
  await socialRequest<unknown>(`/users/${encodeURIComponent(followeeId)}/follow`, {
    method: "POST",
    body: JSON.stringify({ followerId }),
  });
}

export async function unfollowUser(followerId: string, followeeId: string): Promise<void> {
  await socialRequest<unknown>(`/users/${encodeURIComponent(followeeId)}/unfollow`, {
    method: "DELETE",
    body: JSON.stringify({ followerId }),
  });
}
