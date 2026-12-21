"use client";

import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { errorDataNumber, type ResolvedGroupPoolError } from "@/lib/groupPoolErrors";
import { formatGHS } from "@/lib/format";
import { depositHref } from "@/lib/safeRedirect";
import { DEBTS_HREF } from "./DebtJoinBlock";

interface Gate {
  title: string;
  description: string;
  action?: { label: string; href: string };
}

/** What to tell the user, and where to send them, for each blocking join error. */
function gateFor(error: ResolvedGroupPoolError, returnTo: string): Gate {
  switch (error.sheet) {
    case "KYC_REQUIRED":
      return {
        title: "Verify your ID to join",
        description: "Pools are open to verified members only. It takes a few minutes.",
        action: { label: "Verify my ID", href: "/kyc" },
      };
    case "OUTSTANDING_DEBT":
    case "OUTSTANDING_GROUP_DEBT": {
      const owed = errorDataNumber(error, "amountOwedBalance");
      return {
        title: "Clear what you owe first",
        description:
          owed !== null
            ? `You owe ${formatGHS(owed)} from missed payments. You can't join a pool until it's repaid.`
            : "You have an unpaid balance from missed payments. You can't join a pool until it's repaid.",
        action: { label: "See what I owe", href: DEBTS_HREF },
      };
    }
    case "INSUFFICIENT_FUNDS": {
      const needed = errorDataNumber(error, "amountNeeded") ?? errorDataNumber(error, "joinAmount");
      const available = errorDataNumber(error, "availableBalance") ?? 0;
      const shortfall = needed !== null ? Math.max(0, needed - available) : null;
      return {
        title: "Add funds to join",
        description:
          shortfall !== null && shortfall > 0
            ? `You need ${formatGHS(shortfall)} more in your balance to join this pool.`
            : "You don't have enough in your balance to join this pool yet.",
        action: { label: "Add funds", href: depositHref(shortfall, returnTo) },
      };
    }
    default:
      return { title: "You can't join right now", description: error.message };
  }
}

/** Explains why a join was blocked (ID check, debt, balance, limits) and links to the fix. */
export function JoinBlockedDialog({
  error,
  onClose,
  returnTo,
}: {
  error: ResolvedGroupPoolError | null;
  onClose: () => void;
  /** Where the deposit flow brings the user back to. */
  returnTo: string;
}) {
  const router = useRouter();
  const gate = error ? gateFor(error, returnTo) : null;

  return (
    <AlertDialog open={Boolean(gate)} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="sm:max-w-lg">
        {gate && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>{gate.title}</AlertDialogTitle>
              <AlertDialogDescription>{gate.description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-full">{gate.action ? "Not now" : "Close"}</AlertDialogCancel>
              {gate.action && (
                <AlertDialogAction
                  className="rounded-full bg-sb-brand-800 text-white hover:bg-sb-brand-700"
                  onClick={() => {
                    const href = gate.action!.href;
                    onClose();
                    router.push(href);
                  }}
                >
                  {gate.action.label}
                </AlertDialogAction>
              )}
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
