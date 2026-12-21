"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/session";
import { useCurrentUser } from "@/hooks/use-current-user";
import { getModeratorApplication } from "@/services/moderatorService";

interface ModeratorCheck {
  /** Backend user id the answer was fetched for, so an answer never applies to another user. */
  userId: string;
  isModerator: boolean;
}

/** True only when the signed-in user's moderator application status is APPROVED; errors count as not a moderator. */
export function useIsModerator(): { isModerator: boolean; isLoading: boolean } {
  const { userId, isLoaded } = useAuth();
  const { dbUserId } = useCurrentUser();
  const ready = isLoaded && !!userId && !!dbUserId;
  const [check, setCheck] = useState<ModeratorCheck | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    /** Fetches the application status and records whether it is APPROVED. */
    const run = async () => {
      let approved = false;
      try {
        const application = await getModeratorApplication(dbUserId);
        approved = application.status === "APPROVED";
      } catch {
        approved = false;
      }
      if (!cancelled) setCheck({ userId: dbUserId, isModerator: approved });
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [ready, dbUserId]);

  // An answer only counts for the user it was fetched for; until then the hook is loading.
  const current = ready && check?.userId === dbUserId ? check : null;
  return {
    isModerator: current?.isModerator ?? false,
    isLoading: !isLoaded || (ready && current === null),
  };
}
