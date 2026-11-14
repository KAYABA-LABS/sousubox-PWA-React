"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Shield,
  AlertTriangle,
  Users,
  FileText,
  Info,
  Loader2,
  XCircle,
  Repeat,
  HandCoins,
  Wallet,
  Receipt,
  Clock,
  Globe,
  RefreshCw,
  CalendarDays,
} from "lucide-react";
import type { DiscoverPool, AvailablePoolDetails } from "@/lib/api";
import { poolBadge } from "@/lib/pool-format";
import { DebtJoinBlock } from "@/components/pools/DebtJoinBlock";

interface PoolDetailModalProps {
  listItem: DiscoverPool;
  details: AvailablePoolDetails | null;
  isLoadingDetails: boolean;
  detailsError: string | null;
  isOpen: boolean;
  onClose: () => void;
  onJoin: (poolId: string, slots: number) => void;
  isJoining: boolean;
  /** Total the user owes; when > 0 joining is blocked with a link to the debts page. */
  owedTotal?: number;
}

export function PoolDetailModal({
  listItem,
  details,
  isLoadingDetails,
  detailsError,
  isOpen,
  onClose,
  onJoin,
  isJoining,
  owedTotal = 0,
}: PoolDetailModalProps) {
  const slots = 1;
  const [activeTab, setActiveTab] = useState("info");

  const spotsRemaining = details?.spotsRemaining ?? listItem.spotsRemaining;
  const joiningAmount = details?.joinAmount ?? 0;
  const joiningFee = details?.template.joiningFee ?? 0;


  const getFrequencyLabel = (freq: string) => {
    switch (freq?.toUpperCase()) {
      case "DAILY": return "daily";
      case "WEEKLY": return "weekly";
      case "BI_WEEKLY": return "Twice Weekly";
      case "MONTHLY": return "monthly";
      default: return freq?.toLowerCase() || "daily";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-white dark:bg-[#151A1F] border-gray-200 dark:border-white/10 max-w-lg max-h-[90vh] overflow-hidden flex flex-col p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-4 border-b border-gray-200 dark:border-white/10">
          <div className="flex items-start justify-between pr-10">
            <div>
              <DialogTitle className="text-lg font-bold text-gray-900 dark:text-white">{listItem.template.name}</DialogTitle>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {[poolBadge(listItem.template), getFrequencyLabel(listItem.frequency)].filter(Boolean).join(" • ")}
              </p>
            </div>
            <Badge className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">{spotsRemaining} spots left</Badge>
          </div>

          {details && !detailsError && (
            <>
              {/* Slot Selector */}
              {/* <div className="mt-4">
                <p className="text-sm text-gray-700 mb-2">How many slots?</p>
                <div className="flex items-center gap-4">
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => setSlots(Math.max(1, slots - 1))}
                    disabled={slots <= 1}
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <span className="text-2xl font-bold text-gray-900 w-8 text-center">{slots}</span>
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => setSlots(Math.min(spotsRemaining, slots + 1))}
                    disabled={slots >= spotsRemaining}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  You&apos;ll have {slots} {slots === 1 ? "location" : "locations"} in the rotation and contribute{" "}
                  <span className="text-gray-900 font-medium">
                    GH₵{(listItem.contributionAmount * slots).toFixed(2)} {getFrequencyLabel(listItem.frequency)}
                  </span>
                </p>
              </div> */}

              {/* Entry Payment Card */}
              <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl p-4 mt-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-500/15 flex items-center justify-center shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-900 dark:text-gray-100">
                      <span className="font-semibold">Entry payment:</span>{" "}
                      <span className="text-amber-600 dark:text-amber-400 font-bold">GH₵{joiningAmount.toFixed(2)} per slot</span>
                      {" "} It&apos;s added to your payout when it&apos;s your turn.
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Your first contribution would be due on the group&apos;s start day.
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogHeader>

        {/* Body */}
        {isLoadingDetails && !details && (
          <div className="flex-1 flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600 dark:text-emerald-400" />
          </div>
        )}

        {detailsError && (
          <div className="flex-1 flex flex-col items-center justify-center py-16 px-5 text-center">
            <XCircle className="w-10 h-10 text-amber-600 dark:text-amber-400 mb-3" />
            <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">{detailsError}</p>
            <Button variant="secondary" onClick={onClose}>Close</Button>
          </div>
        )}

        {details && !detailsError && (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden flex flex-col">
            <TabsList className="mx-5 mt-4 flex h-auto gap-1 rounded-full bg-emerald-50 p-1.5 dark:bg-emerald-500/10">
              {([
                { value: "info", label: "Info", icon: Info },
                { value: "members", label: "Members", icon: Users },
                { value: "rules", label: "Rules", icon: FileText },
              ] as const).map(({ value, label, icon: Icon }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="flex-1 gap-1.5 rounded-full px-5 py-2 text-sm font-medium text-emerald-800/70 shadow-none transition-all hover:text-emerald-900 dark:text-emerald-200/60 dark:hover:text-emerald-100 data-[state=active]:bg-[#0D4F3C] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-[#0D4F3C]/30 data-[state=active]:hover:bg-[#156B53] dark:data-[state=active]:text-white"
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>

            <div className="flex-1 overflow-y-auto p-5">
              <TabsContent value="info" className="mt-0">
                <div className="space-y-3 border border-gray-200 dark:border-white/10 rounded-xl p-4">
                  {([
                    [Repeat, "Pay", getFrequencyLabel(details.frequency)],
                    [HandCoins, "Payout", `GH₵${details.payoutAmount}`],
                    [Wallet, "Join Amount", `GH₵${joiningAmount.toFixed(2)}`],
                    [Receipt, "Entry Fee", `GH₵${joiningFee.toFixed(2)}`],
                    [Clock, "Late Fee", "GH₵0.00"],
                    [Globe, "Type", "Public"],
                    [RefreshCw, "Cycles", String(details.totalCycles)],
                    [CalendarDays, "Started", details.startDate ? new Date(details.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "TBD"],
                  ] as const).map(([Icon, label, value]) => (
                    <div key={label} className="flex justify-between items-center py-2">
                      <span className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                        <Icon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                        {label}
                      </span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">{value}</span>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="members" className="mt-0">
                <div className="text-center py-8">
                  <Users className="w-10 h-10 text-gray-500 dark:text-gray-400 mx-auto mb-3" />
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                    For everyone&apos;s privacy, other members&apos; names and contacts are hidden.
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Slot numbers are revealed when the group starts.</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
                    {details.currentMemberCount} of {details.template.maxMembers} slots filled
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="rules" className="mt-0">
                <div className="space-y-4">
                  <div className="bg-gray-100 dark:bg-white/5 rounded-xl p-4">
                    <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                      Pay GH₵{details.contributionAmount.toFixed(2)} {getFrequencyLabel(details.frequency)}. After every cycle
                      one person receives GH₵{details.payoutAmount.toFixed(2)} payout. The cycle continues
                      until everyone in the group has had their turn.
                    </p>
                  </div>
                  <div className="bg-gray-100 dark:bg-white/5 rounded-xl p-4">
                    <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                      <span className="font-semibold text-amber-600 dark:text-amber-400">Entry fee:</span>{" "}
                      GH₵{joiningAmount.toFixed(2)} per slot is required as insurance against defaults.
                      {/* This fee is returned in your payout when it&apos;s your turn. */}
                      This Amount is stored as reserve funds for user contributions and used as a lifeline.
                    </p>
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        )}

        {/* Footer */}
        {details && !detailsError && (
          <div className="px-5 pb-5 pt-3 border-t border-gray-200 dark:border-white/10">
            {/* <div className="flex items-start gap-2 mb-4">
              <Shield className="w-4 h-4 text-[#0D4F3C] dark:text-[#156B53] mt-0.5 shrink-0" />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Submit your ID verification to join. Your payout is only released once you&apos;re fully verified.{" "}
                <a href="/kyc" className="text-[#0D4F3C] dark:text-[#156B53] underline">Submit your ID</a>
              </p>
            </div> */}
            {owedTotal > 0 ? (
              <DebtJoinBlock total={owedTotal} />
            ) : (
            <Button
              onClick={() => onJoin(listItem.id, slots)}
              disabled={isJoining}
              className="w-full h-14 bg-[#0D4F3C] hover:bg-[#156B53] text-white font-semibold rounded-full"
            >
              {isJoining ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <><FileText className="w-5 h-5" /> Join Pool</>
              )}
            </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function cn(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(" ");
}
