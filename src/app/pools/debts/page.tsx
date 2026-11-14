"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HandCoins, Info, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import { useDatabaseUserId } from "@/hooks/use-database-user-id";
import { useRefetchOnFocus } from "@/hooks/use-refetch";
import { useGroupPoolService } from "@/services/groupPoolService";
import { api, ApiError, type GroupDebt, type MyGroupDebts } from "@/lib/api";
import { groupPoolsEnabled } from "@/lib/featureFlags";
import { formatGhs } from "@/lib/pool-format";
import { depositHref } from "@/lib/safeRedirect";
import { redemptionBreakdown } from "@/lib/debt";
import { debtCopy } from "@/lib/copy/debt";
import { errorDataNumber, resolveGroupPoolError } from "@/lib/groupPoolErrors";
import { Skeleton } from "@/components/ui/skeleton";
import { GPCard, GPChip, GPPageHeader, GPPrimaryButton } from "@/components/group-pools/ui";
import { RepayDrawer, type RepayTarget } from "@/components/group-pools/RepayDrawer";

const NO_GROUP_DEBT: MyGroupDebts = { totalOutstanding: 0, debts: [] };

export default function MyDebtsPage() {
  const router = useRouter();
  const { userId, ready } = useDatabaseUserId();
  const service = useGroupPoolService();

  const [debts, setDebts] = useState<MyGroupDebts | null>(null);
  const [platformOwed, setPlatformOwed] = useState<number | null>(null);
  const [availableBalance, setAvailableBalance] = useState<number | null>(null);
  const [target, setTarget] = useState<RepayTarget | null>(null);
  const [redeeming, setRedeeming] = useState(false);

  const reload = useCallback(() => {
    if (!ready) return;
    const groupDebts = groupPoolsEnabled
      ? service.getMyDebts(userId).catch((err) => {
          toast.error(resolveGroupPoolError(err).message);
          return NO_GROUP_DEBT;
        })
      : Promise.resolve(NO_GROUP_DEBT);
    Promise.all([groupDebts, api.getUserCheckingAccount(userId).catch(() => null)]).then(([result, account]) => {
      setDebts(result);
      if (account?.success && account.checkingAccount) {
        setAvailableBalance(account.checkingAccount.availableBalance);
        setPlatformOwed(Number(account.checkingAccount.amountOwedBalance ?? 0));
      } else {
        setPlatformOwed((prev) => prev ?? 0);
      }
    });
  }, [ready, service, userId]);

  const redeem = async (total: number) => {
    setRedeeming(true);
    try {
      const result = await api.redeemDebt(userId);
      if (!result.success) throw new ApiError(result.message || "Failed to repay", result.error, { data: result.data });
      toast.success(debtCopy.redeemed);
      reload();
    } catch (err) {
      const error = resolveGroupPoolError(err);
      if (error.code === "INSUFFICIENT_FUNDS") {
        const due = errorDataNumber(error, "redemptionAmountDue") ?? total;
        const shortfall = availableBalance !== null ? Math.max(0, due - availableBalance) : due;
        router.push(depositHref(shortfall || due, "/pools/debts"));
      } else {
        toast.error(error.message);
        if (error.refetch) reload();
      }
    }
    setRedeeming(false);
  };

  useEffect(() => {
    reload();
  }, [reload]);
  useRefetchOnFocus(reload, ready);

  const active = (debts?.debts ?? []).filter((d) => d.outstanding > 0);
  const total = debts?.totalOutstanding ?? 0;
  const loading = debts === null || platformOwed === null;
  const platform = redemptionBreakdown(platformOwed ?? 0);

  return (
    <main id="main-content" role="main" className="min-h-screen bg-[#FBF6EF] dark:bg-[#0C0F14] flex flex-col pb-24 font-sans">
      <GPPageHeader eyebrow="Pools" title={debtCopy.pageTitle} onBack={() => router.back()} />

      <div className="flex-1 px-5 max-w-xl mx-auto w-full space-y-3">
        {!loading && platform.owed > 0 && (
          <PlatformDebtCard
            breakdown={platform}
            availableBalance={availableBalance}
            redeeming={redeeming}
            onRedeem={() => redeem(platform.total)}
          />
        )}

        {loading ? (
          <>
            <Skeleton className="h-36 w-full rounded-[24px] bg-black/5 dark:bg-white/5" />
            <Skeleton className="h-24 w-full rounded-[24px] bg-black/5 dark:bg-white/5" />
          </>
        ) : total <= 0 ? (
          platform.owed > 0 ? null : (
          <GPCard className="flex flex-col items-center text-center py-12">
            <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center mb-4 text-emerald-600 dark:text-emerald-400">
              <PartyPopper className="w-7 h-7" strokeWidth={1.75} />
            </div>
            <h2 className="text-base font-bold text-[#0C0F14] dark:text-white mb-1">{debtCopy.allClear}</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-[240px] leading-relaxed">{debtCopy.allClearHint}</p>
          </GPCard>
          )
        ) : (
          <>
            <GPCard>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {debtCopy.groupTitle}
              </p>
              <p className="text-3xl font-bold text-[#0C0F14] dark:text-white mt-1">{formatGhs(total)}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">{debtCopy.groupExplainer}</p>
              {availableBalance !== null && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Available balance: {formatGhs(availableBalance)}</p>
              )}
              <GPPrimaryButton
                className="mt-4"
                onClick={() => setTarget({ label: "all your group debt", outstanding: total })}
              >
                Repay
              </GPPrimaryButton>
            </GPCard>

            {active.map((debt) => (
              <DebtRow
                key={debt.id}
                debt={debt}
                onRepay={() => setTarget({ poolId: debt.poolId, label: debt.pool.name, outstanding: debt.outstanding })}
              />
            ))}
          </>
        )}

        {!loading && <RepaymentRules />}
      </div>

      <RepayDrawer
        target={target}
        availableBalance={availableBalance}
        returnTo="/pools/debts"
        onClose={() => setTarget(null)}
        onRepaid={reload}
      />
    </main>
  );
}

function DebtRow({ debt, onRepay }: { debt: GroupDebt; onRepay: () => void }) {
  const ended = debt.pool.status === "COMPLETED" || debt.pool.status === "CANCELLED";
  return (
    <GPCard>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#0C0F14] dark:text-white truncate">{debt.pool.name}</h3>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
            {formatGhs(debt.outstanding)} still to repay · {debt.daysMissed} {debt.daysMissed === 1 ? "day" : "days"} missed ·{" "}
            {formatGhs(debt.repaid)} repaid
          </p>
        </div>
        <GPChip tone={ended ? "gray" : debt.pool.status === "PAUSED" ? "amber" : "primary"} className="shrink-0">
          {ended ? "Ended" : debt.pool.status}
        </GPChip>
      </div>
      <div className="mt-3 pt-3 border-t border-black/[0.06] dark:border-white/10 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
          <HandCoins className="w-3.5 h-3.5" />
          Owed to {debt.creditor === "BOND" ? "the pool's guarantee" : "the moderator"}
        </span>
        <button
          onClick={onRepay}
          className="px-4 py-1.5 rounded-full bg-[#0D4F3C] hover:bg-[#156B53] text-white text-xs font-bold"
        >
          Repay
        </button>
      </div>
    </GPCard>
  );
}

function PlatformDebtCard({
  breakdown,
  availableBalance,
  redeeming,
  onRedeem,
}: {
  breakdown: ReturnType<typeof redemptionBreakdown>;
  availableBalance: number | null;
  redeeming: boolean;
  onRedeem: () => void;
}) {
  const rows: [string, string, boolean?][] = [
    [debtCopy.breakdown.owed, formatGhs(breakdown.owed)],
    [debtCopy.breakdown.premium, formatGhs(breakdown.premium)],
    [debtCopy.breakdown.total, formatGhs(breakdown.total), true],
  ];
  return (
    <GPCard data-testid="platform-debt">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">{debtCopy.platformTitle}</p>
      <p className="text-3xl font-bold text-[#0C0F14] dark:text-white mt-1">{formatGhs(breakdown.total)}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">{debtCopy.platformExplainer}</p>
      <dl className="mt-3 space-y-1.5 rounded-xl bg-[#FBF6EF] dark:bg-white/5 p-3">
        {rows.map(([label, value, strong]) => (
          <div key={label} className={`flex justify-between gap-3 text-xs ${strong ? "pt-1.5 border-t border-black/[0.06] dark:border-white/10" : ""}`}>
            <dt className={strong ? "font-bold text-[#0C0F14] dark:text-white" : "text-gray-600 dark:text-gray-300"}>{label}</dt>
            <dd className="font-semibold text-[#0C0F14] dark:text-white">{value}</dd>
          </div>
        ))}
      </dl>
      {availableBalance !== null && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Available balance: {formatGhs(availableBalance)}</p>
      )}
      <GPPrimaryButton className="mt-4" loading={redeeming} onClick={onRedeem}>
        {debtCopy.redeem(breakdown.total)}
      </GPPrimaryButton>
    </GPCard>
  );
}

function RepaymentRules() {
  return (
    <GPCard>
      <p className="flex items-center gap-1.5 text-xs font-bold text-[#0C0F14] dark:text-white mb-2">
        <Info className="w-4 h-4 text-[#0D4F3C] dark:text-emerald-300" /> {debtCopy.howItWorks}
      </p>
      <ul className="list-disc pl-5 space-y-1.5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
        {debtCopy.rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
    </GPCard>
  );
}
