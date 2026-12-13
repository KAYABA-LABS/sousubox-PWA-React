"use client";

import {
  useAuth as useClerkAuth,
  useClerk as useClerkClerk,
  useUser as useClerkUser,
} from "@clerk/nextjs";

/** True only in non-production builds with NEXT_PUBLIC_DEV_BYPASS=true; inlined at build time. */
export const DEV_BYPASS =
  process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DEV_BYPASS === "true";

const DEV_USER_ID = process.env.NEXT_PUBLIC_DEV_USERID ?? "";

const devUser = {
  id: "dev-bypass-clerk-user",
  firstName: "Demo",
  lastName: "User",
  fullName: "Demo User",
  username: "demo_user",
  hasImage: false,
  imageUrl: "",
  primaryEmailAddress: { emailAddress: "demo.user@sousubox.dev" },
  emailAddresses: [{ emailAddress: "demo.user@sousubox.dev" }],
  phoneNumbers: [{ phoneNumber: "+233200000001" }],
  unsafeMetadata: { userId: DEV_USER_ID },
  publicMetadata: {},
  update: async () => devUser,
  reload: async () => devUser,
  createPhoneNumber: async () => ({ prepareVerification: async () => undefined }),
};

/** Signed-in Clerk auth state for the dev bypass; the backend does not enforce tokens. */
function useDevAuth() {
  return {
    isLoaded: true,
    isSignedIn: true,
    userId: devUser.id,
    sessionId: "dev-bypass-session",
    getToken: async () => null,
    signOut: async () => undefined,
  } as unknown as ReturnType<typeof useClerkAuth>;
}

/** Fake Clerk user whose metadata carries the seeded backend user id. */
function useDevUser() {
  return { isLoaded: true, isSignedIn: true, user: devUser } as unknown as ReturnType<
    typeof useClerkUser
  >;
}

/** Clerk handle with a no-op sign-out so the dev session stays signed in. */
function useDevClerk() {
  return { signOut: async () => undefined } as unknown as ReturnType<typeof useClerkClerk>;
}

/** Clerk session hooks, swapped for fixed dev-bypass stand-ins when the bypass is on. */
export const useAuth = DEV_BYPASS ? useDevAuth : useClerkAuth;
export const useUser = DEV_BYPASS ? useDevUser : useClerkUser;
export const useClerk = DEV_BYPASS ? useDevClerk : useClerkClerk;
