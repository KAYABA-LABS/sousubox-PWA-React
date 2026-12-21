"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export default function TransactionDetailPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-sb-canvas flex flex-col items-center justify-center px-5">
      <p className="text-sb-ink-2 mb-4">Transaction details aren’t available yet. Your pool and deposit pages still show your balances.</p>
      <button onClick={() => router.push("/dashboard")} className="text-sb-brand-600 hover:underline">
        <ArrowLeft className="inline-block w-4 h-4 mr-1" />
        Go back
      </button>
    </div>
  );
}
