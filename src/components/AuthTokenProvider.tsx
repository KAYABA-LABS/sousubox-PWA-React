"use client";

import { useEffect, useRef } from "react";
import { useAuth, useClerk, useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import {
  FORBIDDEN_USER_MISMATCH,
  setApiUserIdGetter,
  setAuthErrorHandler,
  setAuthTokenGetter,
  UNAUTHENTICATED,
} from "@/lib/api";
import { isDevMode } from "@/lib/dev";

/** Don't stack the same auth message when several requests fail together. */
const AUTH_NOTICE_COOLDOWN_MS = 10_000;

export function AuthTokenProvider({ children }: { children: React.ReactNode }) {
  const { getToken } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const lastNotice = useRef<Record<string, number>>({});

  useEffect(() => {
    // Every apiFetch / apiUpload call attaches this as `Authorization: Bearer <token>` (F1).
    setAuthTokenGetter(() => getToken());
    setApiUserIdGetter(() => {
      const databaseUserId = user?.unsafeMetadata?.userId;
      if (typeof databaseUserId === "string") return databaseUserId;
      return process.env.NEXT_PUBLIC_DEV_BYPASS === "true"
        ? process.env.NEXT_PUBLIC_DEV_USERID ?? null
        : null;
    });

    return () => {
      setAuthTokenGetter(() => Promise.resolve(null));
      setApiUserIdGetter(() => null);
    };
  }, [getToken, user]);

  useEffect(() => {
    const throttled = (code: string) => {
      const now = Date.now();
      if (now - (lastNotice.current[code] ?? 0) < AUTH_NOTICE_COOLDOWN_MS) return false;
      lastNotice.current[code] = now;
      return true;
    };

    setAuthErrorHandler(({ code, hadToken }) => {
      if (isDevMode()) return;
      if (code === UNAUTHENTICATED) {
        // No token means the session wasn't ready yet; the screen's own error state covers it.
        if (!hadToken || !throttled(code)) return;
        toast.error("Your session has ended. Please sign in again.");
        const here = `${window.location.pathname}${window.location.search}`;
        signOut({ redirectUrl: `/signin?redirect_url=${encodeURIComponent(here)}` }).catch(() => {
          window.location.assign("/signin");
        });
      } else if (code === FORBIDDEN_USER_MISMATCH) {
        if (throttled(code)) toast.error("Something went wrong with your account session. Please try again, or sign out and back in.");
      }
    });
    return () => setAuthErrorHandler(null);
  }, [signOut]);

  return <>{children}</>;
}
