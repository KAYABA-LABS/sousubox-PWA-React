"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export default function PayConfirmPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-sb-canvas flex flex-col items-center justify-center px-5 text-center">
      <h1 className="text-xl font-semibold text-sb-ink mb-2">Bill payment</h1>
      <p className="text-sb-ink-2 mb-6 max-w-sm">
        Consumer bill payments aren’t available yet. No payment was submitted.
      </p>
      <button onClick={() => router.push("/pay")} className="text-sb-brand-600 hover:underline">
        <ArrowLeft className="inline-block w-4 h-4 mr-1" /> Back to payments
      </button>
    </main>
  );
}
