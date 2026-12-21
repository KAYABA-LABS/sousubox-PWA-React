"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Moon, ShieldCheck, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, activeNavId } from "./nav";

/** Sousubox wordmark: green "S" tile, name and tagline. */
export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/dashboard" className="flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sb-brand-500">
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-sb-brand-800 text-[22px] font-bold text-white"
      >
        S
      </span>
      <span className="flex flex-col">
        <span className="text-[19px] leading-tight font-bold tracking-[-0.02em] text-sb-ink">sousubox</span>
        {!compact && <span className="mt-0.5 text-[12px] text-sb-ink-2">Save together</span>}
      </span>
    </Link>
  );
}

/** Light/Dark segmented switch at the bottom of the sidebar. */
function ThemeSwitch() {
  const { mode, setMode } = useTheme();
  const options = [
    { value: "light" as const, label: "Light", icon: Sun },
    { value: "dark" as const, label: "Dark", icon: Moon },
  ];
  return (
    <div role="group" aria-label="Colour theme" className="flex rounded-full bg-sb-surface-2 p-1.5">
      {options.map(({ value, label, icon: Icon }) => {
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => setMode(value)}
            className={cn(
              "flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-[14px] font-medium transition-colors",
              "focus-visible:outline-2 focus-visible:outline-sb-brand-500",
              active ? "bg-sb-surface text-sb-ink shadow-sb-card" : "text-sb-ink-2 hover:text-sb-ink"
            )}
          >
            <Icon aria-hidden="true" className={cn("size-[18px]", active && value === "light" && "text-sb-gold")} strokeWidth={1.75} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** "Protected & trusted" reassurance card pinned above the theme switch. */
function TrustCard() {
  return (
    <div className="overflow-hidden rounded-sb-card border border-sb-line bg-sb-tint">
      <div className="flex items-start gap-3 p-4">
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sb-surface text-sb-brand-600">
          <ShieldCheck className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 pt-0.5">
          <p className="text-[14px] leading-snug font-semibold text-sb-ink">Save with confidence</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-sb-ink-2">Learn how saving together works.</p>
        </div>
      </div>
      <Link href="/learn-more" className="flex min-h-11 items-center justify-between gap-3 border-t border-sb-line bg-sb-surface/60 px-4 text-[13px] font-semibold text-sb-brand-700 transition-colors hover:bg-sb-surface focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sb-brand-500 dark:text-sb-brand-400">
        Learn more <ArrowUpRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}

/** Fixed left navigation shown on large screens. */
export function Sidebar() {
  const active = activeNavId(usePathname());
  return (
    <aside className="sticky top-0 hidden h-dvh w-[272px] shrink-0 flex-col overflow-y-auto border-r border-sb-line bg-sb-surface/50 px-5 pt-7 pb-5 lg:flex">
      <BrandMark />
      <nav aria-label="Main" className="mt-10">
        <p aria-hidden="true" className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-sb-ink-2">Menu</p>
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ id, label, href, icon: Icon }) => {
            const isActive = active === id;
            return (
              <li key={id}>
                <Link
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex h-12 items-center gap-3.5 rounded-xl px-3 text-[15px] font-medium transition-colors",
                    "focus-visible:outline-2 focus-visible:outline-sb-brand-500",
                    isActive ? "bg-sb-tint font-semibold text-sb-brand-700 dark:text-sb-brand-400" : "text-sb-ink-2 hover:bg-sb-surface-2 hover:text-sb-ink"
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn("size-5", isActive ? "text-sb-brand-600" : "text-sb-ink-2")}
                    strokeWidth={1.6}
                  />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-auto flex flex-col gap-4 pt-8">
        <TrustCard />
        <ThemeSwitch />
      </div>
    </aside>
  );
}
