import Link from "next/link";
import { ChevronRight, KeyRound, Plus } from "lucide-react";
import { LinkButton, Skeleton } from "@/components/ds";
import type { UserCheckingAccount } from "@/lib/api";
import { formatGHS } from "@/lib/format";

interface BalanceCardProps {
  account: UserCheckingAccount | null;
  isLoading: boolean;
  /** Outstanding group pool debt, linked to the debts page when above 0. */
  groupDebtTotal?: number;
}

/** A labeled pocket in the account breakdown. */
function MoneyPocket({
  label,
  amount,
  tone,
}: {
  label: string;
  amount: number;
  tone: string;
}) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-2 text-[12px] text-white/75">
        <span
          aria-hidden="true"
          className={`size-2 shrink-0 rounded-full ${tone}`}
        />
        <span className="truncate">{label}</span>
      </p>
      <p className="mt-1 text-[13px] font-semibold text-white tabular">
        {formatGHS(amount)}
      </p>
    </div>
  );
}

/** Dark green account card: available balance, actions and where the money sits. */
export function BalanceCard({
  account,
  isLoading,
  groupDebtTotal = 0,
}: BalanceCardProps) {
  const available = Number(account?.availableBalance ?? 0);
  const locked = Number(account?.lockedBalance ?? 0);
  const owed = Number(account?.amountOwedBalance ?? 0);

  return (
    <section
      aria-labelledby="balance-label"
      className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-8 rounded-sb-hero bg-sb-hero p-6 text-white shadow-sb-pop sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
    >
      <div className="flex min-w-0 flex-col">
        <p id="balance-label" className="text-[14px] text-white/85">
          Available balance
        </p>
        {isLoading ? (
          <Skeleton className="mt-3 h-11 w-64 bg-white/10" />
        ) : (
          <p className="mt-3 flex flex-wrap items-baseline gap-2 leading-none tracking-[-0.03em] tabular">
            <span className="text-[1.25rem] font-medium tracking-normal text-white/70">
              GHS
            </span>
            <span className="break-all text-[2rem] font-bold min-[375px]:text-[2.5rem] sm:text-[2.75rem]">
              {formatGHS(available).replace(/^GHS\s/, "")}
            </span>
          </p>
        )}
        <p className="mt-3 text-[14px] text-white/75">
          Ready to save or contribute.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row md:mt-auto md:pt-6">
          <LinkButton
            href="/deposit"
            variant="light"
            icon={Plus}
            className="h-11 w-full px-5 sm:w-auto"
          >
            Add money
          </LinkButton>
          {/* Not KYC-gated: anyone can preview an invite; the join step checks KYC. */}
          <Link
            href="/pools?invite="
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/25 px-5 text-[14px] font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto"
          >
            <KeyRound aria-hidden="true" className="size-4" /> Join with a code
          </Link>
        </div>
        <p className="mt-3 text-[12px] text-white/70">
          Withdrawals and sending aren’t available yet.
        </p>
      </div>

      <div className="flex flex-col justify-center gap-5 md:border-l md:border-white/10 md:pl-8">
        <p className="text-[14px] text-white/85">Money at a glance</p>
        {isLoading ? (
          <>
            <Skeleton className="h-2.5 w-full rounded-full bg-white/10" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-10 bg-white/10" />
              <Skeleton className="h-10 bg-white/10" />
            </div>
          </>
        ) : (
          <>
            <div
              role="img"
              aria-label={`Available ${formatGHS(available)}; locked in pools and plans ${formatGHS(locked)}`}
              className="flex h-2.5 overflow-hidden rounded-full bg-white/10"
            >
              <span
                className="bg-sb-brand-300"
                style={{
                  width: `${available + locked > 0 ? (available / (available + locked)) * 100 : 0}%`,
                }}
              />
              <span
                className="bg-sb-brand-500"
                style={{
                  width: `${available + locked > 0 ? (locked / (available + locked)) * 100 : 0}%`,
                }}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <MoneyPocket
                label="Available"
                amount={available}
                tone="bg-sb-brand-300"
              />
              <MoneyPocket
                label="In pools & plans"
                amount={locked}
                tone="bg-sb-brand-500"
              />
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-white/15 pt-3">
              <p className="flex items-center gap-2 text-[12px] text-white/75">
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full bg-sb-gold"
                />
                Owed to pools
              </p>
              <p className="text-[13px] font-semibold text-white tabular">
                {formatGHS(owed)}
              </p>
            </div>
            {groupDebtTotal > 0 && (
              <Link
                href="/pools#what-i-owe"
                className="-mt-2 flex items-center justify-between gap-3 rounded-lg text-[12px] text-sb-gold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Group pool debt</span>
                <span className="flex items-center gap-0.5 text-[13px] font-semibold tabular">
                  {formatGHS(groupDebtTotal)}{" "}
                  <ChevronRight aria-hidden="true" className="size-3.5" />
                </span>
              </Link>
            )}
          </>
        )}
      </div>
    </section>
  );
}
