"use client";

import {
  useAuth as useClerkAuth,
  useClerk as useClerkClerk,
  useUser as useClerkUser,
} from "@clerk/nextjs";
import { isDevBypassEnabled } from "@/lib/dev";
import { devBypassUserId } from "@/lib/api";

/**
 * Drop-in replacement for Clerk's useAuth. With NEXT_PUBLIC_DEV_BYPASS=true it
 * reports the session as loaded and signed in as NEXT_PUBLIC_DEV_USERID, so
 * pages render without waiting on Clerk. Otherwise it returns Clerk's own values.
 */
export function useAuth(): ReturnType<typeof useClerkAuth> {
  const clerk = useClerkAuth();
  if (!isDevBypassEnabled()) return clerk;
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

/**
 * Drop-in replacement for Clerk's useUser. With the dev bypass on it returns a
 * local dev user whose metadata carries the bypass user id, so pages that read
 * the backend id or name do not wait on Clerk.
 */
export function useUser(): ReturnType<typeof useClerkUser> {
  const clerk = useClerkUser();
  if (!isDevBypassEnabled()) return clerk;
  const userId = devBypassUserId();
  const user = {
    id: userId ?? "dev-user",
    firstName: "Dev",
    lastName: "User",
    fullName: "Dev User",
    imageUrl: "",
    hasImage: false,
    primaryEmailAddress: null,
    primaryPhoneNumber: null,
    phoneNumbers: [],
    emailAddresses: [],
    externalAccounts: [],
    unsafeMetadata: { userId },
    publicMetadata: {},
    update: async () => {
      throw new Error("Profile changes are not available in the dev bypass.");
    },
  };
  return { ...clerk, isLoaded: true, isSignedIn: Boolean(userId), user } as unknown as ReturnType<typeof useClerkUser>;
}

/**
 * Drop-in replacement for Clerk's useClerk. With the dev bypass on, signOut is
 * a no-op so the dev session stays signed in; otherwise Clerk's own handle.
 */
export function useClerk(): ReturnType<typeof useClerkClerk> {
  const clerk = useClerkClerk();
  if (!isDevBypassEnabled()) return clerk;
  return { ...clerk, signOut: async () => undefined } as unknown as ReturnType<typeof useClerkClerk>;
}
