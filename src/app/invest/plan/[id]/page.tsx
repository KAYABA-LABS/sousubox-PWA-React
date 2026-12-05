"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/session";
import { toast } from "sonner";
import { useSavingsService } from "@/services/savingsService";
import { isDevMode } from "@/lib/dev";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Loader2,
  TrendingUp,
  Calendar,
  DollarSign,
  Clock,
} from "lucide-react";
const TYPE_COLORS: Record<string, string> = {
  FLEXIBLE_SAVINGS: "#009961",
  TIMELOCK_VAULT: "#4A80F0",
  TARGET_FUND: "#F59E0B",
  AUTOSAVE: "#7C3AED",
};

export default function ActivePlanDetailPage() {
  const router = useRouter();
  const params = useParams();
  const planId = params.id as string;
  const { userId, isLoaded } = useAuth();
  const savingsService = useSavingsService();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [plan, setPlan] = useState<Record<string, any> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadPlan = async () => {
    if (!userId && !isDevMode()) return;
    try {
      const data = await savingsService.getInstrumentById(userId || "", planId);
      setPlan(data as Record<string, unknown>);
    } catch {
      toast.error("Failed to load plan");
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if (!isLoaded || (!userId && !isDevMode()) || !planId) return;
    loadPlan();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, userId, planId]);


  if (!isLoaded || isLoading) {
    return (
      <div className="min-h-screen bg-sb-canvas flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-sb-brand-600" />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-sb-canvas flex items-center justify-center">
        <p className="text-sb-ink-2">Plan not found</p>
      </div>
    );
  }

  const color = TYPE_COLORS[plan.type] || "var(--sb-brand-800)";
  const progress = plan.targetAmount > 0 ? Math.min((plan.currentBalance / plan.targetAmount) * 100, 100) : 0;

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
          <Button variant="ghost" size="icon" onClick={() => router.back()} aria-label="Go back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-lg font-bold text-sb-ink">{plan.name}</h1>
        </div>
      </motion.header>

      {/* Balance Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-5 rounded-2xl p-5 relative overflow-hidden"
        style={{ backgroundColor: `${color}15`, borderColor: `${color}30`, borderWidth: 1 }}
      >
        <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full border-4" style={{ borderColor: `${color}10` }} />
        <p className="text-xs text-sb-ink-2 font-semibold tracking-wider">CURRENT BALANCE</p>
        <h2 className="text-3xl font-extrabold text-sb-ink mt-1">
          GH₵ {plan.currentBalance?.toLocaleString("en-US", { minimumFractionDigits: 2 }) || "0.00"}
        </h2>
        <div className="flex items-center gap-4 mt-3">
          <div className="flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" style={{ color }} />
            <span className="text-xs font-semibold" style={{ color }}>10% p.a.</span>
          </div>
          <div className="text-xs text-sb-ink-2">
            Target: GH₵ {plan.targetAmount?.toLocaleString() || "0"}
          </div>
        </div>
      </motion.div>

      {/* Progress */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mx-5 mt-4 bg-sb-surface border border-sb-line rounded-2xl p-5"
      >
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm text-sb-ink-2">Progress</p>
          <p className="text-sm font-semibold" style={{ color }}>{progress.toFixed(0)}%</p>
        </div>
        <div className="h-2 bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, backgroundColor: color }} />
        </div>
        <div className="flex justify-between text-xs text-sb-ink-2 mt-2">
          <span>GH₵ {plan.currentBalance?.toLocaleString() || "0"} saved</span>
          <span>GH₵ {plan.targetAmount?.toLocaleString() || "0"} target</span>
        </div>
      </motion.div>

      {/* Details */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mx-5 mt-4 bg-sb-surface border border-sb-line rounded-2xl divide-y divide-gray-200 dark:divide-white/10"
      >
        <div className="flex items-center gap-3 p-4">
          <div className="w-10 h-10 rounded-xl bg-sb-surface-2 flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-sb-ink-2" />
          </div>
          <div className="flex-1">
            <p className="text-xs text-sb-ink-2">Contribution Amount</p>
            <p className="text-sm font-semibold text-sb-ink">GH₵ {plan.contributionAmount?.toLocaleString() || "0"}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <div className="w-10 h-10 rounded-xl bg-sb-surface-2 flex items-center justify-center">
            <Calendar className="w-5 h-5 text-sb-ink-2" />
          </div>
          <div className="flex-1">
            <p className="text-xs text-sb-ink-2">Frequency</p>
            <p className="text-sm font-semibold text-sb-ink">{plan.frequency?.replace("_", " ").toLowerCase().replace(/\b\w/g, (l: string) => l.toUpperCase()) || "Monthly"}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <div className="w-10 h-10 rounded-xl bg-sb-surface-2 flex items-center justify-center">
            <Clock className="w-5 h-5 text-sb-ink-2" />
          </div>
          <div className="flex-1">
            <p className="text-xs text-sb-ink-2">Status</p>
            <p className="text-sm font-semibold" style={{ color }}>{plan.status}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <div className="w-10 h-10 rounded-xl bg-sb-surface-2 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-sb-ink-2" />
          </div>
          <div className="flex-1">
            <p className="text-xs text-sb-ink-2">Type</p>
            <p className="text-sm font-semibold text-sb-ink">{plan.type?.replace("_", " ") || "Savings"}</p>
          </div>
        </div>
      </motion.div>

      {plan.nextContributionDue && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mx-5 mt-4 rounded-2xl p-4"
          style={{ backgroundColor: `${color}10`, borderColor: `${color}20`, borderWidth: 1 }}
        >
          <p className="text-xs font-semibold" style={{ color }}>NEXT CONTRIBUTION</p>
          <p className="text-lg font-bold text-sb-ink mt-1">
            {new Date(plan.nextContributionDue).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </motion.div>
      )}

      <p className="mx-5 mt-4 text-sm text-sb-ink-2">
        Manual contributions and withdrawals for personal savings are not currently supported.
      </p>
    </main>
  );
}
