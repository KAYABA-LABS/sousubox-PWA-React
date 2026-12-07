"use client";

import { useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useAuth } from "@/lib/session";
import { devBypassUserId, resetApiUserIdGetter, setApiUserIdGetter, setAuthTokenGetter } from "@/lib/api";

export function AuthTokenProvider({ children }: { children: React.ReactNode }) {
  const { getToken } = useAuth();
  const { user } = useUser();

  useEffect(() => {
    setAuthTokenGetter(() => getToken());
    setApiUserIdGetter(() => {
      const databaseUserId = user?.unsafeMetadata?.userId;
      if (typeof databaseUserId === "string") return databaseUserId;
      return devBypassUserId();
    });

    return () => {
      setAuthTokenGetter(() => Promise.resolve(null));
      resetApiUserIdGetter();
    };
  }, [getToken, user]);

  return <>{children}</>;
}
