import { ApiError, getApiAuthToken, type BackendEnvelope } from "@/lib/api";

export const SUPPORT_CATEGORIES = ["GENERAL", "ACCOUNT", "PAYMENT", "POOL", "KYC", "DISPUTE"] as const;
export type SupportTicketCategory = (typeof SUPPORT_CATEGORIES)[number];
export type SupportTicketStatus = "OPEN" | "AWAITING_USER" | "RESOLVED" | "CLOSED";

export interface SupportTicketMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderRole: "USER" | "ADMIN" | string;
  content: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  category: SupportTicketCategory;
  subject: string;
  status: SupportTicketStatus;
  poolId: string | null;
  disputeId: string | null;
  assignedTo: string | null;
  resolvedAt: string | null;
  lastMessageAt: string;
  createdAt: string;
  updatedAt: string;
  messages?: SupportTicketMessage[];
}

export interface CreateSupportTicketInput {
  category: SupportTicketCategory;
  subject: string;
  message: string;
  poolId?: string;
}

export const SUPPORT_SUBJECT_MAX = 120;
export const SUPPORT_MESSAGE_MAX = 4000;

async function supportFetch<T>(path: string, options: RequestInit = {}): Promise<BackendEnvelope<T>> {
  const token = await getApiAuthToken();
  const response = await fetch(`/api/backend${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const result = (await response.json().catch(() => ({}))) as Partial<BackendEnvelope<T>> & {
    details?: string[] | string;
  };
  if (!response.ok || !result.success) {
    const detailText = result.details
      ? `: ${typeof result.details === "string" ? result.details : result.details.join("; ")}`
      : "";
    throw new ApiError(`${result.message || result.error || `API error ${response.status}`}${detailText}`, result.error);
  }
  if (result.data === undefined) {
    throw new ApiError("The support service returned an incomplete response", "INCOMPLETE_SUPPORT_RESPONSE");
  }
  return result as BackendEnvelope<T>;
}

function userTicketsPath(userId: string) {
  return `/users/${encodeURIComponent(userId)}/support-tickets`;
}

export const supportService = {
  async listTickets(userId: string, signal?: AbortSignal): Promise<SupportTicket[]> {
    const response = await supportFetch<SupportTicket[]>(userTicketsPath(userId), { signal });
    return response.data;
  },

  async getTicket(userId: string, ticketId: string, signal?: AbortSignal): Promise<SupportTicket> {
    const response = await supportFetch<SupportTicket>(
      `${userTicketsPath(userId)}/${encodeURIComponent(ticketId)}`,
      { signal },
    );
    return response.data;
  },

  async createTicket(userId: string, input: CreateSupportTicketInput): Promise<SupportTicket> {
    const response = await supportFetch<SupportTicket>(userTicketsPath(userId), {
      method: "POST",
      body: JSON.stringify(input),
    });
    return response.data;
  },

  async sendMessage(userId: string, ticketId: string, message: string): Promise<SupportTicketMessage> {
    const response = await supportFetch<SupportTicketMessage>(
      `${userTicketsPath(userId)}/${encodeURIComponent(ticketId)}/messages`,
      { method: "POST", body: JSON.stringify({ message }) },
    );
    return response.data;
  },
};
