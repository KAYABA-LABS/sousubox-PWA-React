"use client";

import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ds";
import { cn } from "@/lib/utils";

interface PoolDetailHeaderProps {
  title: string;
  badgeLabel: string;
  badgeTone: "emerald" | "amber";
  onBack: () => void;
  wide?: boolean;
}

/** Page header: back button, the full pool name (wraps, never truncates) and a status badge. */
export function PoolDetailHeader({ title, badgeLabel, badgeTone, onBack, wide = false }: PoolDetailHeaderProps) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("mx-auto grid w-full grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3 px-5 pt-6 pb-5 sm:grid-cols-[2.75rem_minmax(0,1fr)_auto]", wide ? "max-w-5xl" : "max-w-xl")}
    >
      <button
        onClick={onBack}
        aria-label="Go back"
        className="flex size-11 shrink-0 items-center justify-center rounded-full border border-sb-line bg-sb-surface transition-colors hover:bg-sb-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-500"
      >
        <ArrowLeft aria-hidden="true" className="size-4 text-sb-ink" />
      </button>
      <h1 className="min-w-0 pt-2 text-lg leading-7 font-semibold text-balance text-sb-ink sm:text-2xl sm:leading-7">{title}</h1>
      <Badge tone={badgeTone === "emerald" ? "success" : "warning"} dot className="col-start-2 mt-3 justify-self-start sm:col-start-3 sm:mt-2.5">
        {badgeLabel}
      </Badge>
    </motion.header>
  );
}
