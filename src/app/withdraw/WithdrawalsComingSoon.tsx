"use client";

import { useRouter } from "next/navigation";
import { GPFullPageMessage } from "@/components/group-pools/ui";

export function WithdrawalsComingSoon() {
  const router = useRouter();
  return (
    <GPFullPageMessage
      title="Withdrawals are coming soon"
      message="You'll be able to send money from your SousuBoxx balance to your mobile money account here. Your balance stays safe in the meantime."
      actionLabel="Back to home"
      onAction={() => router.push("/dashboard")}
    />
  );
}
