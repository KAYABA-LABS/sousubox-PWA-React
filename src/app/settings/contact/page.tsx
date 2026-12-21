"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, LifeBuoy } from "lucide-react";

export default function ContactSupport() {
  return (
    <main id="main-content" className="min-h-dvh bg-sb-canvas px-5 py-7 pb-28 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/settings"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-sb-ink-2 transition-colors hover:text-sb-ink focus-visible:outline-2 focus-visible:outline-sb-brand-600"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Settings
        </Link>
        <div className="rounded-sb-card border border-sb-line bg-sb-surface p-6 sm:p-8">
          <span className="flex size-12 items-center justify-center rounded-full bg-sb-tint text-sb-brand-700">
            <LifeBuoy aria-hidden="true" className="size-6" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-sb-ink">Contact support</h1>
          <p className="mt-2 text-sm leading-6 text-sb-ink-2">
            Send a support request and keep its replies together in your inbox.
          </p>
          <Link
            href="/support"
            className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-sb-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sb-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-600 sm:w-auto"
          >
            Open support inbox
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </main>
  );
}
