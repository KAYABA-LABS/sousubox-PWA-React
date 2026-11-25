"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
 
 

export default function PayPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-sb-canvas flex flex-col items-center justify-center px-5 text-center">
      <p className="text-lg font-semibold text-sb-ink mb-2">Bill payments aren’t available yet.</p>
      <p className="text-sm text-sb-ink-2 max-w-sm mb-6">
        This app doesn’t currently support consumer biller payments, so no payment can be made here.
      </p>
      <button onClick={() => router.push("/dashboard")} className="text-sb-brand-600 hover:underline">
        <ArrowLeft className="inline-block w-4 h-4 mr-1" /> Back to dashboard
      </button>
    </main>
  );
}
