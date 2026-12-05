"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/session";
import { useSavingsService } from "@/services/savingsService";
import { isDevMode } from "@/lib/dev";
import {
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Leaf,
  Lock,
  Target,
  RefreshCw,
  Calendar,
  DollarSign,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const PLANS: Record<string, { name: string; shortName: string; color: string; gradientFrom: string; gradientTo: string; icon: React.ElementType; instrumentType: "FLEXIBLE_SAVINGS" | "TIMELOCK_VAULT" | "TARGET_FUND" | "AUTOSAVE" }> = {
  flex: { name: "Flex Save", shortName: "Flex", color: "#009961", gradientFrom: "#00B377", gradientTo: "#00874E", icon: Leaf, instrumentType: "FLEXIBLE_SAVINGS" },
  fixed: { name: "Fixed Savings", shortName: "Fixed", color: "#4A80F0", gradientFrom: "#5B8FF9", gradientTo: "#2C5FD4", icon: Lock, instrumentType: "TIMELOCK_VAULT" },
  goal: { name: "Goal Booster", shortName: "Goal", color: "#F59E0B", gradientFrom: "#FBBF24", gradientTo: "#D97706", icon: Target, instrumentType: "TARGET_FUND" },
  auto: { name: "Auto Save Plan", shortName: "Auto", color: "#7C3AED", gradientFrom: "#8B5CF6", gradientTo: "#6D28D9", icon: RefreshCw, instrumentType: "AUTOSAVE" },
};

export default function PlanReviewPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { userId } = useAuth();
  const savingsService = useSavingsService();

  const planId = searchParams.get("plan") || "flex";
  const planName = searchParams.get("name") || "My Savings";
  const amount = parseFloat(searchParams.get("amount") || "0");
  const frequency = searchParams.get("frequency") || "MONTHLY";
  const targetAmount = parseFloat(searchParams.get("target") || "0");

  const plan = PLANS[planId] || PLANS.flex;
  const Icon = plan.icon;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");



  const handleSubmit = async () => {
    if (!userId && !isDevMode()) return;
    setIsSubmitting(true);
    setError("");
    try {
      const baseData = {
        name: planName,
        targetAmount: targetAmount || amount * 10,
        contributionAmount: amount,
        frequency,
        startDate: new Date().toISOString().split("T")[0],
      };

      const activationData = {
        ...baseData,
        ...(planId === "goal" ? { targetDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0] } : {}),
        configuration: planId === "flex"
          ? { maxWithdrawalsPerMonth: 3, emergencyWithdrawalLimit: amount * 0.5, emergencyWithdrawalFee: 0.05, minimumBalance: 0 }
          : planId === "fixed"
            ? { lockPeriodDays: 365, earlyWithdrawalPenalty: 0.1, allowPartialLocks: false }
            : planId === "goal"
              ? { allowPartialWithdrawal: false }
              : { deductionSource: "SAVINGS_ACCOUNT", minimumBalance: 0, contributionDay: new Date().getDate() },
      };

      await savingsService.activatePlan(userId || "", plan.instrumentType, activationData);

      setIsSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to activate plan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <main id="main-content" role="main" className="min-h-screen bg-sb-canvas flex flex-col items-center justify-center px-5">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 15 }}
          className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
          style={{ backgroundColor: `${plan.color}20` }}
        >
          <CheckCircle2 className="w-10 h-10" style={{ color: plan.color }} />
        </motion.div>
        <h1 className="text-2xl font-bold text-sb-ink mb-2">Plan Activated</h1>
        <p className="text-sm text-sb-ink-2 text-center mb-6">
          Your {plan.name} instrument is active. Automatic contributions aren’t switched on yet, so add money yourself when you’re ready.
        </p>
        <Button
          onClick={() => router.push("/invest")}
          className="px-6 py-3 rounded-xl text-gray-900 font-semibold"
          style={{ backgroundColor: plan.color }}
        >
          View Portfolio
        </Button>
      </main>
    );
  }

  return (
    <main id="main-content" role="main" className="min-h-screen bg-sb-canvas flex flex-col pb-24">
      {/* Header */}
      <motion.header
        role="banner"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-5 pt-6 pb-4"
      >
        <div className="flex items-center gap-3">
          <Button
            onClick={() => router.back()}
            className="w-10 h-10 rounded-full border border-sb-line flex items-center justify-center"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5 text-sb-ink-2" />
          </Button>
          <h1 className="text-lg font-bold text-sb-ink">Review Plan</h1>
        </div>
      </motion.header>

      {/* Plan Card */}
      <div className="mx-5 mb-6">
        <div
          className="rounded-2xl p-5 relative overflow-hidden"
          style={{ background: `linear-gradient(135deg, ${plan.gradientFrom}, ${plan.gradientTo})` }}
        >
          <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full border-4 border-gray-200" />
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gray-200 flex items-center justify-center">
              <Icon className="w-6 h-6 text-gray-900" />
            </div>
            <div>
              <p className="text-xs text-gray-900/60 uppercase tracking-wider font-bold">{plan.shortName} Savings</p>
              <p className="text-lg font-bold text-gray-900">{planName}</p>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-900/60">Monthly Contribution</p>
              <p className="text-xl font-bold text-gray-900">GH₵ {amount.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="flex-1 px-5 space-y-4">
        <h2 className="text-base font-bold text-sb-ink">Plan Summary</h2>

        <Card className="bg-sb-surface border border-sb-line rounded-2xl divide-y divide-gray-200 dark:divide-white/10 shadow-none">
          <div className="flex items-center gap-3 p-4">
            <div className="w-10 h-10 rounded-xl bg-sb-surface-2 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-sb-ink-2" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-sb-ink-2">Contribution Amount</p>
              <p className="text-sm font-semibold text-sb-ink">GH₵ {amount.toLocaleString()}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-4">
            <div className="w-10 h-10 rounded-xl bg-sb-surface-2 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-sb-ink-2" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-sb-ink-2">Frequency</p>
              <p className="text-sm font-semibold text-sb-ink">{frequency.replace("_", " ").toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase())}</p>
            </div>
          </div>
        </Card>

        {error && <p className="text-sm text-red-500 dark:text-red-400">{error}</p>}
      </div>

      {/* CTA */}
      <div className="fixed bottom-0 left-0 right-0 lg:left-[272px] px-5 pb-6 pt-3 bg-sb-canvas border-t border-sb-line">
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full py-4 rounded-xl text-gray-900 font-bold text-base transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          style={{ backgroundColor: plan.color }}
        >
          {isSubmitting ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            "Confirm & Create Plan"
          )}
        </Button>
      </div>
    </main>
  );
}
