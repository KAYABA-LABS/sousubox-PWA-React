"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  ArrowUp,
  ArrowDown,
  ArrowRightLeft,
  CreditCard,
  ShieldAlert,
  Calendar,
  Lock,
  ChevronRight,
  Users,
  ShieldCheck,
  CheckCircle2,
  Plus,
  BanknoteX,
  KeyRound
} from "lucide-react";
import { groupPoolsEnabled } from "@/lib/featureFlags";
import { poolHref } from "@/lib/pool-format";
import { useAuth, useUser } from "@clerk/nextjs";
import { Dock } from "@/components/dashboard/Dock";
import { useUnreadNotifications } from "@/hooks/use-unread-notifications";
import { usePoolService } from "@/services/poolService";
import { useSavingsService } from "@/services/savingsService";
import { useKycService } from "@/services/kycService";
import {
  api,
  type UserPoolMembership,
  type ActivePoolListItem,
  type SavingsGoal,
  type UserProfile,
  type UserRecentContribution,
  type UserCheckingAccount,
  type KycStatus,
} from "@/lib/api";
import { isDevMode } from "@/lib/dev";

// Badge styling per KYC status, tuned to read on the dark green balance card
const KYC_BADGE_STYLES: Record<
  KycStatus["status"],
  { container: string; dot: string; text: string; label: string }
> = {
  VERIFIED: {
    container: "bg-emerald-400/20 border-emerald-300/30",
    dot: "bg-emerald-300",
    text: "text-emerald-100",
    label: "VERIFIED",
  },
  PENDING: {
    container: "bg-amber-400/20 border-amber-300/30",
    dot: "bg-amber-300",
    text: "text-amber-100",
    label: "PENDING",
  },
  UNDER_REVIEW: {
    container: "bg-sky-400/20 border-sky-300/30",
    dot: "bg-sky-300",
    text: "text-sky-100",
    label: "UNDER REVIEW",
  },
  REJECTED: {
    container: "bg-red-500/25 border-red-300/30",
    dot: "bg-red-300",
    text: "text-red-100",
    label: "REJECTED",
  },
  EXPIRED: {
    container: "bg-orange-500/20 border-orange-300/30",
    dot: "bg-orange-300",
    text: "text-orange-100",
    label: "EXPIRED",
  },
  NOT_SUBMITTED: {
    container: "bg-white/10 border-white/10",
    dot: "bg-white/50",
    text: "text-white/70",
    label: "NOT VERIFIED",
  },
};

export default function ClientDashboard() {
  const router = useRouter();
  const { userId, isLoaded } = useAuth();
  const { user } = useUser();
  const databaseUserId =typeof user?.unsafeMetadata?.userId === "string" ? user.unsafeMetadata.userId : null;
  const searchParams = useSearchParams();

  const poolService = usePoolService();
  const savingsService = useSavingsService();
  const kycService = useKycService();

  const [userName, setUserName] = useState("******");
  const [isLoading, setIsLoading] = useState(true);

  // Live Backend State
  const [pools, setPools] = useState<UserPoolMembership[]>([]);
  const [activePools, setActivePools] = useState<ActivePoolListItem[]>([]);
  const [recentContributions, setRecentContributions] = useState<UserRecentContribution[]>([]);
  const [savings, setSavings] = useState<SavingsGoal[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [checkingAccount, setCheckingAccount] = useState<UserCheckingAccount | null>(null);
  const [groupDebtTotal, setGroupDebtTotal] = useState(0);
  const [kycStatus, setKycStatus] = useState<KycStatus["status"]>("NOT_SUBMITTED");
  const isKycVerified = kycStatus === "VERIFIED";
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    if (!databaseUserId && !isDevMode()) {
      router.push("/signin");
      return;
    }

   

    // Fetch live backend data
    const fetchBackendData = async () => {
      try {
        const [userPoolsData, ActivePoolsData, JoinedPoolsData, savingsData, kycStatusData, profileData, recentContributionsData, checkingAccountData] = await Promise.all([
          poolService.getUserPools(databaseUserId || ""),
          poolService.getActivePools(databaseUserId || ""),
          poolService.getJoinedPools(databaseUserId || ""),
          savingsService.getSavingsGoals(databaseUserId || ""),
          kycService.getStatus(databaseUserId || ""),
          api.getUserProfile(databaseUserId || "").catch(() => null),
          poolService.getRecentContributions(databaseUserId || "", 5).catch(() => []),
          api.getUserCheckingAccount(databaseUserId || "").catch(() => null),
        ]);

        console.log(ActivePoolsData);
        console.log(JoinedPoolsData);

        setPools(userPoolsData);
        setActivePools(ActivePoolsData);
        setSavings(savingsData || []);
        setRecentContributions(recentContributionsData || []);

        setKycStatus(kycStatusData?.status ?? "NOT_SUBMITTED");

        if (checkingAccountData?.success && checkingAccountData.checkingAccount) {
          setCheckingAccount(checkingAccountData.checkingAccount);
        }

        if (profileData && profileData.data) {
          setProfile(profileData.data);
          setUserName(profileData.data.firstName || "*******");
        }
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBackendData();

    if (groupPoolsEnabled) {
      api
        .getMyGroupDebts(databaseUserId || "")
        .then((res) => setGroupDebtTotal(res.data?.totalOutstanding ?? 0))
        .catch(() => {});
    }

    // Welcome alerts from verification success redirect
    const wasVerified =
      searchParams?.get("verified") === "true" ||
      sessionStorage.getItem("verified") === "true";

    if (wasVerified) {
      setShowWelcome(true);
      setKycStatus("VERIFIED");
      if (sessionStorage.getItem("verified") === "true") {
        sessionStorage.removeItem("verified");
      }
    }
  }, [userId, isLoaded, user, router, searchParams]);

  useEffect(() => {
    if (!showWelcome) return;
    const t = setTimeout(() => setShowWelcome(false), 5000);
    return () => clearTimeout(t);
  }, [showWelcome]);

  const unreadCount = useUnreadNotifications(isLoaded);

  const handleDeposit = () => router.push("/deposit");
  const handleWithdraw = () => router.push("/withdraw");
  const handleTransfer = () => router.push("/transfer");
  const handlePay = () => router.push("/pay");

  // Balances come straight from the checking account; show 0 until it loads.
  const availableBalance = Number(checkingAccount?.availableBalance ?? 0);
  const lockedBalance = Number(checkingAccount?.lockedBalance ?? 0);
  const amountOwedBalance = Number(checkingAccount?.amountOwedBalance ?? 0);

  console.log("balances:" , availableBalance, lockedBalance, amountOwedBalance)

  const kycBadge = KYC_BADGE_STYLES[kycStatus] ?? KYC_BADGE_STYLES.NOT_SUBMITTED;

  // Active pools still awaiting this cycle's contribution
  const pendingActivePools = activePools.filter(
    (p) => p.contributionStatus?.toUpperCase() === "PENDING"
  );

  return (
    <div className="min-h-screen bg-[#FBF6EF] dark:bg-[#0C0F14] flex flex-col pb-32 font-sans">
      {/* ── HEADER ── */}
      <header className="px-5 pt-6 pb-4">
        <div className="flex items-center justify-between max-w-xl mx-auto w-full">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#0D4F3C] flex items-center justify-center text-white font-bold text-lg">
              {profile?.firstName?.charAt(0).toUpperCase() || "*******"}
            </div>
            <div>
              <p className="text-[10px] text-gray-500 dark:text-gray-400 tracking-widest uppercase font-semibold">Welcome</p>
              <p className="text-base font-bold text-[#0C0F14] dark:text-white flex items-center gap-1.5">
                {userName}
                {isKycVerified && <CheckCircle2 className="w-4 h-4 text-[#0D4F3C] dark:text-[#156B53]" />}
              </p>
            </div>
          </div>

          <button
            onClick={() => router.push("/inbox")}
            aria-label={unreadCount ? `Inbox, ${unreadCount} unread` : "Inbox"}
            className="w-10 h-10 rounded-full bg-white dark:bg-[#151A1F] hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center border border-black/[0.06] dark:border-white/10 relative transition-colors shadow-[0_1px_3px_rgba(0,0,0,0.06)] dark:shadow-black/20"
          >
            <Bell className="w-[18px] h-[18px] text-gray-500 dark:text-gray-400" strokeWidth={1.75} />
            {!!unreadCount && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 border-2 border-white dark:border-[#151A1F] text-[9px] font-bold text-white flex items-center justify-center">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* ── ALERTS (Welcome or Status) ── */}
      <AnimatePresence>
        {showWelcome && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="mx-5 mb-4 max-w-xl lg:mx-auto w-auto lg:w-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-400 rounded-2xl px-4 py-3 flex items-center gap-3"
          >
            <ShieldCheck className="w-5 h-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <div className="text-sm">
              <span className="font-semibold">Verification complete!</span> Welcome aboard Sousubox.
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 px-5 space-y-5 max-w-xl mx-auto w-full">
        {/* ── KYC VERIFICATION PROMPT ── */}
        {!isKycVerified && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-[24px] p-5 bg-white dark:bg-[#151A1F] border border-black/[0.04] dark:border-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-black/20"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-500/10 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
                <ShieldAlert className="w-5 h-5" strokeWidth={2} />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-[#0C0F14] dark:text-white">Complete KYC verification</h3>
                <p className="text-[13px] text-gray-500 dark:text-gray-400 leading-relaxed">
                  Verify your identity to unlock deposits, transfers and savings pools, and to start moving up to Gold.
                </p>
                <button
                  onClick={() => router.push("/kyc")}
                  className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-[#0D4F3C] hover:bg-[#156B53] active:scale-95 text-white text-xs font-bold rounded-full transition-all"
                >
                  Start verification
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── BALANCE CARD ── */}
        <div className={`relative rounded-[28px] overflow-hidden shadow-[0_4px_16px_rgba(0,0,0,0.12),0_16px_40px_rgba(0,0,0,0.10)] dark:shadow-black/40 transition-opacity duration-300 ${!isKycVerified ? "opacity-60" : ""}`}>
          <div className="absolute inset-0 bg-gradient-to-br from-[#0D4F3C] to-[#156B53] z-0" />

          {/* Decorative rings, kept subtle against the dark green base */}
          <div className="absolute right-[-40px] top-[-40px] w-[180px] h-[180px] rounded-full bg-[#B58A28]/60 z-0" />
          <svg className="absolute left-[-20px] bottom-[-40px] w-[160px] h-[160px] opacity-[0.10] text-white z-0" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="1" />
            <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="0.7" />
          </svg>

          <div className="relative p-6 space-y-6 z-10">
            {/* Top Row */}
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="text-[10px] text-white/60 uppercase tracking-widest font-semibold">Available balance</span>
                <h1 className="text-3xl font-bold tracking-tight text-white">
                  GHS {availableBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </h1>
              </div>
              <div className={`flex items-center gap-1.5 px-3 py-1 border rounded-full ${kycBadge.container}`}>
                <div className={`w-1.5 h-1.5 rounded-full ${kycBadge.dot}`} />
                <span className={`text-[9px] font-bold tracking-wider ${kycBadge.text}`}>
                  {kycBadge.label}
                </span>
              </div>
            </div>

            {/* Split Locked Details */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-white/60">
                  <Lock className="w-3.5 h-3.5" />
                  <span className="text-[9px] font-bold uppercase tracking-wider">Locked in pools</span>
                </div>
                <p className="text-sm font-bold text-white">
                  GHS {lockedBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div className="border-l border-white/10 pl-4 space-y-0.5">
                <div className="flex items-center gap-1.5 text-white/60">
                  <BanknoteX className="w-3.5 h-3.5" />
                  <span className="text-[9px] font-bold uppercase tracking-wider">Defaulted Payments</span>
                </div>
                <p className="text-sm font-bold text-white">
                  GHS {amountOwedBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </p>
                {groupDebtTotal > 0 && (
                  <button
                    onClick={() => router.push("/pools/debts")}
                    className="flex items-center gap-0.5 text-[10px] font-semibold text-[#D4A843] hover:underline"
                  >
                    Group debt GHS {groupDebtTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    <ChevronRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Quick Action Row */}
            <div className={`grid ${groupPoolsEnabled ? "grid-cols-4 gap-1.5" : "grid-cols-4 gap-2"} pt-2`}>
              <QuickActionButton icon={ArrowDown} label="Deposit" onClick={handleDeposit} enabled={isKycVerified} />
              <QuickActionButton icon={ArrowUp} label="Withdraw" onClick={handleWithdraw} enabled={isKycVerified} />
              {/* <QuickActionButton icon={ArrowRightLeft} label="Transfer" onClick={handleTransfer} enabled={isKycVerified} /> */}
              <QuickActionButton icon={CreditCard} label="Pay" onClick={handlePay} enabled={isKycVerified} />
              {groupPoolsEnabled && (
                // Not KYC-gated: the invite preview is open to everyone; the join step checks KYC.
                <QuickActionButton icon={KeyRound} label="Join pool" onClick={() => router.push("/pools/join")} enabled />
              )}
            </div>
          </div>
        </div>

        {/* ── DUE SOON BANNER ── */}
        {/* {isKycVerified && dueSoon && (
          <div className="rounded-[24px] p-4 bg-white dark:bg-[#151A1F] border border-black/[0.04] dark:border-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-black/20 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-500/10 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
              <Calendar className="w-5 h-5" strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-[11px] font-bold text-[#0C0F14] dark:text-white uppercase tracking-wide">Settle up</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium truncate mt-0.5">
                {dueSoon.pool.template.name} — contribution due soon
              </p>
            </div>
            <button
              onClick={() => router.push(`/pools/${dueSoon.pool.id}`)}
              className="px-4 py-2 bg-[#0D4F3C] hover:bg-[#156B53] active:scale-95 text-white font-bold text-xs rounded-full transition-all shrink-0"
            >
              Pay now
            </button>
          </div>
        )} */}

        {/* ── PENDING ACTIVE POOLS ── */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#0C0F14] dark:text-white">Pending Contributions</h2>
            {pendingActivePools.length > 0 && (
              <button
                onClick={() => router.push("/pools?tab=active")}
                className="text-xs font-semibold text-[#0D4F3C] dark:text-[#156B53] hover:text-[#0D4F3C]/80 dark:hover:text-[#156B53]/80"
              >
                See all
              </button>
            )}
          </div>
          {!isLoading && pendingActivePools.length === 0 ? (
            <div className="rounded-2xl p-5 bg-white dark:bg-[#151A1F] border border-black/[0.04] dark:border-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-black/20 flex flex-col items-center text-center gap-3">
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                No current pending contributions
              </p>
              {activePools.length === 0 && (
                <button
                  onClick={() => router.push("/pools?tab=discover")}
                  className="px-4 py-2 bg-[#0D4F3C] hover:bg-[#156B53] active:scale-95 text-white font-bold text-xs rounded-full transition-all flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                  Find a pool
                </button>
              )}
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
              {isLoading ? (
                <>
                  <PoolCardSkeleton />
                  <PoolCardSkeleton />
                  <PoolCardSkeleton />
                </>
              ) : (
                <>
                  {pendingActivePools.map((pool) => (
                    <PoolCardCompact
                      key={pool.id}
                      pool={pool}
                      onClick={() => router.push(poolHref(pool.id, pool.template, "active"))}
                    />
                  ))}
                  <button
                    onClick={() => router.push("/pools?tab=discover")}
                    className="shrink-0 w-[140px] h-[136px] rounded-2xl bg-transparent border-[1.5px] border-dashed border-black/15 dark:border-white/15 cursor-pointer flex flex-col items-center justify-center gap-1.5 text-gray-500 dark:text-gray-400 text-xs font-semibold hover:border-[#0D4F3C]/30 dark:hover:border-[#156B53]/30 hover:text-[#0D4F3C] dark:hover:text-[#156B53] transition-colors"
                  >
                    <Plus className="w-[22px] h-[22px]" strokeWidth={1.75} />
                    Find a pool
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* ── RECENT TRANSACTIONS ── */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#0C0F14] dark:text-white">Recent Contributions</h2>
            {recentContributions.length > 0 && (
              <button
                onClick={() => router.push("/activity")}
                className="text-xs font-semibold text-[#0D4F3C] dark:text-[#156B53] hover:text-[#0D4F3C]/80 dark:hover:text-[#156B53]/80"
              >
                See all
              </button>
            )}
          </div>
          {!isLoading && recentContributions.length === 0 ? (
            <div className="rounded-2xl p-5 bg-white dark:bg-[#151A1F] border border-black/[0.04] dark:border-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-black/20 flex flex-col items-center text-center gap-3">
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                No recent contributions
              </p>
              {activePools.length === 0 && (
                <button
                  onClick={() => router.push("/pools?tab=discover")}
                  className="px-4 py-2 bg-[#0D4F3C] hover:bg-[#156B53] active:scale-95 text-white font-bold text-xs rounded-full transition-all flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                  Find a pool
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {isLoading ? (
                <>
                  <RecentContributionCardSkeleton />
                  <RecentContributionCardSkeleton />
                  <RecentContributionCardSkeleton />
                </>
              ) : (
                recentContributions.map((entry) => (
                  <RecentContributionCard
                    key={entry.id}
                    entry={entry}
                    onClick={() => router.push(`/pools/${entry.poolId}?type=active`)}
                  />
                ))
              )}
            </div>
          )}
        </div>
      </main>

      {/* ── NAVIGATION DOCK ── */}
      <Dock activeItem="home" onItemClick={(href) => router.push(href)} />
    </div>
  );
}

// ─── HELPER COMPONENTS ────────────────────────────────────────────────────────
interface QuickActionButtonProps {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
  enabled: boolean;
}

function QuickActionButton({ icon: Icon, label, onClick, enabled }: QuickActionButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={!enabled}
      className={`min-w-0 flex flex-col items-center justify-center gap-1.5 px-1 py-2.5 min-[380px]:p-3 rounded-2xl transition-all ${
        enabled
          ? "bg-white/10 hover:bg-white/15 active:scale-95 cursor-pointer"
          : "bg-white/5 opacity-40 cursor-not-allowed"
      }`}
    >
      <div className="w-9 h-9 min-[380px]:w-10 min-[380px]:h-10 rounded-full bg-white/10 flex items-center justify-center">
        <Icon className="w-5 h-5 text-white" strokeWidth={1.75} />
      </div>
      <span className="text-[10px] text-white/70 font-semibold whitespace-nowrap">{label}</span>
    </button>
  );
}

interface PoolCardCompactProps {
  pool: ActivePoolListItem;
  onClick: () => void;
}

function PoolCardCompact({ pool, onClick }: PoolCardCompactProps) {
  const progress = pool.totalCycles > 0 ? pool.currentCycle / pool.totalCycles : 0;
  return (
    <button
      onClick={onClick}
      className="shrink-0 w-[140px] h-[136px] p-3.5 rounded-2xl bg-white dark:bg-[#151A1F] border border-black/[0.04] dark:border-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-black/20 text-left cursor-pointer flex flex-col justify-between gap-2 hover:border-[#0D4F3C]/30 dark:hover:border-[#156B53]/30 active:scale-[0.98] transition-all"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#0C0F14] dark:text-white truncate">{pool.template.name}</p>
          <p className="text-[10px] text-gray-500 dark:text-gray-400 font-medium mt-0.5">
            Cycle {pool.currentCycle} of {pool.totalCycles}
          </p>
        </div>
        <ProgressRing value={progress} size={32} stroke={3}>
          <span className="text-[8px] font-bold text-[#0D4F3C] dark:text-[#156B53]">{Math.round(progress * 100)}%</span>
        </ProgressRing>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#0C0F14] dark:text-white">
          GHS {pool.contributionAmount.toLocaleString("en-US")}
        </span>
        <span className="px-2 py-0.5 rounded-full text-[8px] font-bold tracking-wide uppercase bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400">
          {pool.contributionStatus}
        </span>
      </div>
    </button>
  );
}

function ShimmerBlock({ className = "" }: { className?: string }) {
  return <div className={`skeleton-shimmer rounded-md ${className}`} />;
}

function PoolCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="shrink-0 w-[140px] h-[136px] p-3.5 rounded-2xl bg-white dark:bg-[#151A1F] border border-black/[0.04] dark:border-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-black/20 flex flex-col justify-between gap-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1.5">
          <ShimmerBlock className="h-3 w-4/5" />
          <ShimmerBlock className="h-2.5 w-3/5" />
        </div>
        <ShimmerBlock className="shrink-0 w-8 h-8 rounded-full" />
      </div>
      <div className="flex items-center justify-between">
        <ShimmerBlock className="h-3 w-10" />
        <ShimmerBlock className="h-3.5 w-12 rounded-full" />
      </div>
    </div>
  );
}

interface RecentContributionCardProps {
  entry: UserRecentContribution;
  onClick: () => void;
}

function RecentContributionCard({ entry, onClick }: RecentContributionCardProps) {
  return (
    <button
      onClick={onClick}
      className="w-full p-4 rounded-2xl bg-white dark:bg-[#151A1F] border border-black/[0.04] dark:border-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-black/20 text-left cursor-pointer flex items-center gap-3 hover:border-[#0D4F3C]/30 dark:hover:border-[#156B53]/30 active:scale-[0.98] transition-all"
    >
      <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
        <CheckCircle2 className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-[#0C0F14] dark:text-white truncate">{entry.poolName}</p>
        <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium mt-0.5">Cycle {entry.cycleNumber}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-bold text-[#0C0F14] dark:text-white">GHS {entry.amount.toLocaleString("en-US")}</p>
        <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[8px] font-bold tracking-wide uppercase bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
          Paid
        </span>
      </div>
    </button>
  );
}

function RecentContributionCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="w-full p-4 rounded-2xl bg-white dark:bg-[#151A1F] border border-black/[0.04] dark:border-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-black/20 flex items-center gap-3"
    >
      <ShimmerBlock className="w-10 h-10 rounded-full shrink-0" />
      <div className="flex-1 min-w-0 space-y-1.5">
        <ShimmerBlock className="h-3.5 w-2/3" />
        <ShimmerBlock className="h-2.5 w-1/3" />
      </div>
      <div className="text-right shrink-0 space-y-1.5">
        <ShimmerBlock className="h-3.5 w-14 ml-auto" />
        <ShimmerBlock className="h-3 w-10 rounded-full ml-auto" />
      </div>
    </div>
  );
}

interface ProgressRingProps {
  value: number;
  size: number;
  stroke: number;
  children?: React.ReactNode;
}

function ProgressRing({ value, size, stroke, children }: ProgressRingProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, value));
  const offset = circumference * (1 - clamped);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-black/10 dark:text-white/10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-[#0D4F3C] dark:text-[#156B53]"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
