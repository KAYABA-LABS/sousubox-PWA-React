"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { eligibilityRows } from "@/lib/moderatorEligibility";
import type { EligibilityFailure, ModeratorEligibilitySnapshot } from "@/lib/api";

interface EligibilityChecklistProps {
  failures: EligibilityFailure[];
  snapshot?: Partial<ModeratorEligibilitySnapshot> | null;
}

export function EligibilityChecklist({ failures, snapshot }: EligibilityChecklistProps) {
  const rows = eligibilityRows(failures, snapshot);

  return (
    <ul className="space-y-2" aria-label="Eligibility">
      {rows.map((row) => (
        <li key={row.code} className="flex items-start gap-3 rounded-xl bg-[#FBF6EF] dark:bg-white/5 px-3 py-2.5">
          {row.met ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-label="Met" />
          ) : (
            <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" aria-label="Not met" />
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0C0F14] dark:text-white">{row.label}</p>
            {row.message && <p className="text-xs text-gray-600 dark:text-gray-300">{row.message}</p>}
            {row.value !== null && (
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                You: {row.value}
                {row.required !== null && ` · Needed: ${row.required}`}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
