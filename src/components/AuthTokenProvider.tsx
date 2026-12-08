"use client";

import { useEffect } from "react";
import { useAuth, useUser } from "@/lib/session";
import { resetApiUserIdGetter, setApiUserIdGetter, setAuthTokenGetter } from "@/lib/api";

export function AuthTokenProvider({ children }: { children: React.ReactNode }) {
  const { getToken } = useAuth();
  const { user } = useUser();

  useEffect(() => {
    setAuthTokenGetter(() => getToken());
    setApiUserIdGetter(() => {
      const databaseUserId = user?.unsafeMetadata?.userId;
      if (typeof databaseUserId === "string") return databaseUserId;
      return null;
    });

    return () => {
      setAuthTokenGetter(() => Promise.resolve(null));
      resetApiUserIdGetter();
    };
  }, [getToken, user]);

  return <>{children}</>;
}
