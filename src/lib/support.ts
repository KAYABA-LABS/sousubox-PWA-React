import type { SupportTicketCategory, SupportTicketStatus } from "@/lib/api";

export const SUBJECT_MAX = 120;
export const MESSAGE_MAX = 4000;

/** Matches the backend's `SupportTicketCategory` enum. */
export const SUPPORT_CATEGORIES: { value: SupportTicketCategory; label: string; hint: string }[] = [
  { value: "GENERAL", label: "General question", hint: "Anything else about SousuBoxx." },
  { value: "ACCOUNT", label: "My account", hint: "Profile, sign-in or account status." },
  { value: "PAYMENT", label: "Deposits & payments", hint: "A deposit, charge or balance looks wrong." },
  { value: "POOL", label: "A pool", hint: "A question about one of your pools." },
  { value: "KYC", label: "ID verification", hint: "Problems verifying your identity." },
  { value: "DISPUTE", label: "Dispute in a pool", hint: "Something unfair happened in a pool. Our team will review it." },
];

/** Categories that show the pool picker. DISPUTE requires a pool; POOL may have one. */
export const categoryNeedsPool = (category: SupportTicketCategory) => category === "DISPUTE";
export const categoryOffersPool = (category: SupportTicketCategory) => category === "DISPUTE" || category === "POOL";

export const TICKET_STATUS: Record<SupportTicketStatus, { label: string; tone: "primary" | "amber" | "emerald" | "gray"; hint: string }> = {
  OPEN: { label: "Open", tone: "primary", hint: "Waiting for our support team." },
  AWAITING_USER: { label: "Reply needed", tone: "amber", hint: "Support replied. Over to you." },
  RESOLVED: { label: "Resolved", tone: "emerald", hint: "Marked as solved. Reply to reopen it." },
  CLOSED: { label: "Closed", tone: "gray", hint: "This ticket is closed. Open a new one if you need more help." },
};

export const categoryLabel = (category: string) =>
  SUPPORT_CATEGORIES.find((c) => c.value === category)?.label ?? category;

export function isSupportCategory(value: string | null | undefined): value is SupportTicketCategory {
  return SUPPORT_CATEGORIES.some((c) => c.value === value);
}

/** Link to the new-ticket form, optionally prefilled (e.g. "Report a problem with this pool"). */
export function supportNewTicketHref(prefill: { category?: SupportTicketCategory; poolId?: string } = {}) {
  const params = new URLSearchParams();
  if (prefill.category) params.set("category", prefill.category);
  if (prefill.poolId) params.set("poolId", prefill.poolId);
  const qs = params.toString();
  return `/support/new${qs ? `?${qs}` : ""}`;
}

export const supportTicketHref = (ticketId: string) => `/support/${encodeURIComponent(ticketId)}`;
