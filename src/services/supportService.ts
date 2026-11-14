"use client";

import { useMemo } from "react";
import { api, ApiError, type CreateSupportTicketBody, type GroupEnvelope } from "@/lib/api";

async function unwrap<T>(request: Promise<GroupEnvelope<T>>, fallback: string): Promise<T> {
  const result = await request;
  if (!result.success) {
    throw new ApiError(result.message || result.error || fallback, result.error, {
      details: result.details,
      data: result.data,
    });
  }
  return result.data as T;
}

export function useSupportService() {
  return useMemo(
    () => ({
      createTicket: (userId: string, body: CreateSupportTicketBody) =>
        unwrap(api.createSupportTicket(userId, body), "Failed to send your ticket"),
      listTickets: async (userId: string) =>
        (await unwrap(api.listSupportTickets(userId), "Failed to load tickets")) ?? [],
      getTicket: (userId: string, ticketId: string) =>
        unwrap(api.getSupportTicket(userId, ticketId), "Failed to load ticket"),
      reply: (userId: string, ticketId: string, message: string) =>
        unwrap(api.replyToSupportTicket(userId, ticketId, { message }), "Failed to send message"),
    }),
    []
  );
}
