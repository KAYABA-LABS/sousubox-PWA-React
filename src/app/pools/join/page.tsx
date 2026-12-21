"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/session";
import { isValidInviteCode, normalizeInviteCode } from "@/lib/inviteCode";
import { clearPendingInviteCode, readPendingInviteCode, savePendingInviteCode } from "@/lib/pendingInvite";

/**
 * Shareable invite link: /pools/join?code=ABCD2345.
 * Signed-out visitors sign in first (the code is kept and they come back here);
 * signed-in users land on Pools with the invite preview open.
 */
export default function JoinPoolLinkPage() {
  return (
    <Suspense fallback={<Redirecting />}>
      <JoinPoolLink />
    </Suspense>
  );
}

function JoinPoolLink() {
  const router = useRouter();
  const params = useSearchParams();
  const { isLoaded, isSignedIn } = useAuth();

  useEffect(() => {
    if (!isLoaded) return;
    const fromUrl = normalizeInviteCode(params.get("code") ?? "");
    const code = isValidInviteCode(fromUrl) ? fromUrl : readPendingInviteCode();

    if (!isSignedIn) {
      if (code) savePendingInviteCode(code);
      const back = code ? `/pools/join?code=${encodeURIComponent(code)}` : "/pools/join";
      router.replace(`/signin?redirect_url=${encodeURIComponent(back)}`);
      return;
    }

    clearPendingInviteCode();
    router.replace(code ? `/pools?invite=${encodeURIComponent(code)}` : "/pools?invite=");
  }, [isLoaded, isSignedIn, params, router]);

  return <Redirecting />;
}

function Redirecting() {
  return (
    <main id="main-content" className="flex min-h-dvh items-center justify-center bg-sb-canvas px-6">
      <p role="status" className="text-[15px] text-sb-ink-2">
        Opening your invite…
      </p>
    </main>
  );
}
