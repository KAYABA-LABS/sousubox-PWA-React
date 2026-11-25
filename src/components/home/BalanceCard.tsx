import Link from "next/link";
import { ArrowUpRight, Plus, Send, Wallet } from "lucide-react";
import { LinkButton, Skeleton } from "@/components/ds";
import type { UserCheckingAccount } from "@/lib/api";
import { formatGHS } from "@/lib/format";

interface BalanceCardProps {
  account: UserCheckingAccount | null;
  isLoading: boolean;
}

/** Round outlined icon action on the balance card. */
function CircleAction({ href, label, icon: Icon }: { href: string; label: string; icon: typeof Send }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="flex size-10 items-center justify-center rounded-full border border-white/25 text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
    >
      <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
    </Link>
  );
}

/** A labeled pocket in the account breakdown. */
function MoneyPocket({ label, amount, tone }: { label: string; amount: number; tone: string }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-2 text-[12px] text-white/75">
        <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${tone}`} />
        <span className="truncate">{label}</span>
      </p>
      <p className="mt-1 text-[13px] font-semibold text-white tabular">{formatGHS(amount)}</p>
    </div>
  );
}

/** Dark green account card: available balance, actions and where the money sits. */
export function BalanceCard({ account, isLoading }: BalanceCardProps) {
  const available = Number(account?.availableBalance ?? 0);
  const locked = Number(account?.lockedBalance ?? 0);
  const owed = Number(account?.amountOwedBalance ?? 0);

  return (
    <section aria-labelledby="balance-label" className="grid gap-8 rounded-sb-hero bg-sb-hero p-6 text-white shadow-sb-pop sm:p-7 md:grid-cols-[1fr_1fr]">
      <div className="flex flex-col">
        <p id="balance-label" className="flex items-center gap-2.5 text-[14px] text-white/85">
          <Wallet aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
          Available balance
        </p>
        {isLoading ? (
          <Skeleton className="mt-4 h-11 w-64 bg-white/10" />
        ) : (
          <p className="mt-3 text-[2.5rem] leading-none font-bold tracking-[-0.03em] tabular sm:text-[2.75rem]">{formatGHS(available)}</p>
        )}
        <p className="mt-3 text-[13px] text-white/65">Ready to save, send or contribute.</p>
        <div className="mt-6 flex items-center gap-3 md:mt-auto">
          <LinkButton href="/deposit" variant="light" icon={Plus} className="h-10 px-4">
            Add money
          </LinkButton>
          <CircleAction href="/withdraw" label="Withdraw" icon={ArrowUpRight} />
          <CircleAction href="/transfer" label="Send money" icon={Send} />
        </div>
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
              <span className="bg-sb-brand-300" style={{ width: `${available + locked > 0 ? (available / (available + locked)) * 100 : 0}%` }} />
              <span className="bg-sb-brand-500" style={{ width: `${available + locked > 0 ? (locked / (available + locked)) * 100 : 0}%` }} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <MoneyPocket label="Available" amount={available} tone="bg-sb-brand-300" />
              <MoneyPocket label="In pools & plans" amount={locked} tone="bg-sb-brand-500" />
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-white/15 pt-3">
              <p className="flex items-center gap-2 text-[12px] text-white/75">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-sb-gold" />
                Owed to pools
              </p>
              <p className="text-[13px] font-semibold text-white tabular">{formatGHS(owed)}</p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
