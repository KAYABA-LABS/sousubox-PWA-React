"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/hooks/use-current-user";
import { isDevMode } from "@/lib/dev";
import { Button } from "@/components/ui/button";
export default function WithdrawPage() {
  const router = useRouter();
  const { isLoaded, dbUserId } = useCurrentUser();

  useEffect(() => {
    if (isLoaded && !dbUserId && !isDevMode()) router.push("/signin");
  }, [dbUserId, isLoaded, router]);

  return (
    <main id="main-content" role="main" className="min-h-screen bg-sb-canvas text-sb-ink flex flex-col items-center justify-center px-5">
      <div className="max-w-lg space-y-4 text-center">
        <h1 className="text-xl font-semibold">Withdrawals aren&apos;t available yet</h1>
        <p className="text-sm text-sb-ink-2">
          Withdrawals are temporarily unavailable while payout processing is being completed. Your balance has not been changed.
        </p>
        <Button onClick={() => router.push("/dashboard")} className="bg-sb-brand-800 hover:bg-sb-brand-700 text-white">
          Return to dashboard
        </Button>
      </div>
    </main>
  );
}

