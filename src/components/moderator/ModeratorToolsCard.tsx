"use client";

import Link from "next/link";
import { Card, LinkButton } from "@/components/ds";
import { useIsModerator } from "./useIsModerator";

/** Rail card for approved moderators: one primary way into the console, two quieter links; renders nothing for anyone else. */
export function ModeratorToolsCard() {
  const { isModerator, isLoading } = useIsModerator();
  if (isLoading || !isModerator) return null;

  return (
    <Card>
      <p className="text-[13px] text-sb-ink-2">Moderator</p>
      <h2 className="mt-1 text-[20px] leading-snug font-semibold text-sb-ink">Your group pools</h2>
      <LinkButton href="/manage/moderator" variant="outline" size="lg" trailingArrow className="mt-4 w-full justify-between">
        Open console
      </LinkButton>
      <nav aria-label="Moderator links" className="mt-2 flex flex-col">
        {[
          { href: "/manage/group-pools", label: "Manage group pools" },
          { href: "/manage/group-pools/new", label: "Create a group pool" },
        ].map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-11 items-center rounded-lg text-[14px] font-semibold text-sb-brand-700 transition-colors hover:text-sb-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sb-brand-500 dark:text-sb-brand-400"
          >
            {label}
          </Link>
        ))}
      </nav>
    </Card>
  );
}
