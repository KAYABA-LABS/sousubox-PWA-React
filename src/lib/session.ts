"use client";

import { useAuth as useClerkAuth } from "@clerk/nextjs";
import { devBypassUserId } from "@/lib/api";

/**
 * Drop-in replacement for Clerk's useAuth. With NEXT_PUBLIC_DEV_BYPASS=true it
 * reports the session as loaded and signed in as NEXT_PUBLIC_DEV_USERID, so
 * pages render without waiting on Clerk. Otherwise it returns Clerk's own values.
 */
export function useAuth(): ReturnType<typeof useClerkAuth> {
  const clerk = useClerkAuth();
  if (process.env.NEXT_PUBLIC_DEV_BYPASS !== "true") return clerk;
  const userId = devBypassUserId();
  return {
    ...clerk,
    isLoaded: true,
    isSignedIn: Boolean(userId),
    userId,
    sessionId: null,
    getToken: async () => null,
  } as ReturnType<typeof useClerkAuth>;
}
