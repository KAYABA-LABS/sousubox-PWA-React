"use client";

import { ApiError, getApiAuthToken } from "@/lib/api";

/** Turns backend validation details (strings, objects or arrays) into one readable line. */
function describeDetails(details: unknown): string | null {
  if (!details) return null;
  if (typeof details === "string") return details;
  if (Array.isArray(details)) {
    return details
      .map((item) => (typeof item === "string" ? item : (item as { message?: string })?.message ?? JSON.stringify(item)))
      .join("; ");
  }
  return JSON.stringify(details);
}

/**
 * Calls the backend through the /api/backend rewrite with the Clerk token.
 * FormData bodies keep the browser's multipart content type. Failed envelopes
 * become an ApiError carrying the backend code.
 */
export async function backendFetch<T extends { success?: boolean; data?: unknown }>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getApiAuthToken();
  const isForm = options.body instanceof FormData;
  const response = await fetch(`/api/backend${path}`, {
    ...options,
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = (await response.json().catch(() => ({}))) as T & {
    message?: string;
    error?: string;
    code?: string;
    details?: unknown;
    errors?: unknown;
  };
  if (!response.ok || body.success === false) {
    const detail = describeDetails(body.details ?? body.errors);
    const message = body.message || body.error || `API error ${response.status}`;
    throw new ApiError(detail ? `${message}: ${detail}` : message, body.code ?? body.error);
  }
  return body;
}
