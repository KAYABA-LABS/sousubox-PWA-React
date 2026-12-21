"use client";

import { Dock } from "@/components/dashboard/Dock";
import { ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ActivityPage() {
  const router = useRouter();

  return (
    <main id="main-content" role="main" className="min-h-screen bg-sb-canvas flex flex-col pb-32">
      <header className="px-5 pt-6 pb-4">
        <h1 className="text-2xl font-bold text-sb-ink">Activity</h1>
      </header>
      <section className="flex-1 px-5 py-2 text-center" role="status">
        <div className="py-20">
          <div className="w-16 h-16 rounded-full bg-sb-surface flex items-center justify-center mx-auto mb-4">
            <ArrowUpRight className="w-8 h-8 text-sb-ink-2" />
          </div>
          <p className="text-sb-ink-2 text-base">Transaction history isn’t available yet</p>
          <p className="text-sb-ink-2 text-sm mt-2">
            This app doesn’t have a consumer transaction-history service, so there are no verified transactions to show.
          </p>
        </div>
      </section>
      <Dock activeItem="" onItemClick={(href) => router.push(href)} />
    </main>
  );
}
