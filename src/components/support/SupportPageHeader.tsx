import Link from "next/link";
import { ArrowLeft, LifeBuoy } from "lucide-react";
import type { ReactNode } from "react";

interface SupportPageHeaderProps {
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
  action?: ReactNode;
}

export function SupportPageHeader({
  title,
  description,
  backHref,
  backLabel = "Support inbox",
  action,
}: SupportPageHeaderProps) {
  return (
    <header className="flex flex-col gap-5 border-b border-sb-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {backHref ? (
          <Link href={backHref} className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-sb-ink-2 hover:text-sb-brand-600 focus-visible:outline-2 focus-visible:outline-sb-brand-600">
            <ArrowLeft aria-hidden="true" className="size-4" />
            {backLabel}
          </Link>
        ) : (
          <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-sb-brand-700">
            <LifeBuoy aria-hidden="true" className="size-4" />
            Support
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-sb-ink sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-sb-ink-2">{description}</p>
      </div>
      {action}
    </header>
  );
}
