"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export default function PayAmountPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-sb-canvas flex flex-col items-center justify-center px-5">
      <p className="text-sb-ink-2 mb-4">Bill payments aren’t available yet. No payment has been started.</p>
      <button onClick={() => router.push("/pay")} className="text-sb-brand-600 hover:underline">
        <ArrowLeft className="inline-block w-4 h-4 mr-1" />
        Go back
      </button>
    </div>
  );
}
