"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/session";
import { PiggyBank } from "lucide-react";
import { Badge, Card, CardHeader, EmptyNote, ListRow, Skeleton } from "@/components/ds";
import { useCurrentUser } from "@/hooks/use-current-user";
import { isDevMode } from "@/lib/dev";
import { formatGHS } from "@/lib/format";
import { getSavingsAccount, type SavingsAccountSummary } from "@/services/savingsAccountService";
import { maskTail } from "@/components/account/useAccountData";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; account: SavingsAccountSummary }
  | { status: "error"; message: string };

/** Savings account balances, interest rate and status for the home page. */
export function SavingsAccountCard() {
  const { userId, isLoaded } = useAuth();
  const { dbUserId } = useCurrentUser();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isLoaded || (!userId && !isDevMode())) return;
    let cancelled = false;
    getSavingsAccount(dbUserId)
      .then((account) => {
        if (!cancelled) setState({ status: "ready", account });
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setState({ status: "error", message: cause instanceof Error ? cause.message : "Could not load your savings account." });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, userId, dbUserId, attempt]);

  return (
    <Card>
      <CardHeader icon={PiggyBank} title="Savings account" boxedIcon className="mb-4" />
      {state.status === "loading" ? (
        <div className="flex flex-col gap-3" role="status" aria-label="Loading savings account">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-4 w-56" />
        </div>
      ) : state.status === "error" ? (
        <div className="flex flex-col items-start gap-3">
          <EmptyNote>{state.message}</EmptyNote>
          <button
            type="button"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((count) => count + 1);
            }}
            className="inline-flex min-h-10 items-center rounded-full border border-sb-line px-4 text-[14px] font-semibold text-sb-ink hover:bg-sb-surface-2"
          >
            Try again
          </button>
        </div>
      ) : (
        <SavingsAccountBody account={state.account} />
      )}
    </Card>
  );
}

/** Balances and account facts once the savings account has loaded. */
function SavingsAccountBody({ account }: { account: SavingsAccountSummary }) {
  const active = account.accountStatus === "ACTIVE";
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-[13px] text-sb-ink-2">Available to save or withdraw</p>
        <p className="mt-1 text-[28px] leading-tight font-bold tracking-[-0.02em] text-sb-ink tabular-nums">
          {formatGHS(account.availableBalance)}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4 border-t border-sb-line pt-4">
        <div>
          <p className="text-[12px] text-sb-ink-2">Locked</p>
          <p className="mt-0.5 text-[15px] font-semibold text-sb-ink tabular-nums">{formatGHS(account.lockedBalance)}</p>
        </div>
        <div>
          <p className="text-[12px] text-sb-ink-2">Interest rate</p>
          <p className="mt-0.5 text-[15px] font-semibold text-sb-ink tabular-nums">{account.interestRate}% p.a.</p>
        </div>
      </div>
      <div className="border-t border-sb-line">
        <ListRow label="Account" value={maskTail(account.accountNumber)} />
        <ListRow
          label="Status"
          value={<Badge tone={active ? "success" : "warning"}>{active ? "Active" : account.accountStatus}</Badge>}
        />
      </div>
    </div>
  );
}
