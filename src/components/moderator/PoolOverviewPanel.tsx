"use client";

import { useState } from "react";
import { Copy, RefreshCw } from "lucide-react";
import { Badge, Card, CardHeader, ListRow } from "@/components/ds";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatGHS } from "@/lib/format";
import { cancelGroupPool, extendFormingDeadline, regenerateInviteCode, topUpBond } from "@/services/moderatorService";
import { ReasonDialog } from "./ReasonDialog";
import { runModeratorAction } from "./runModeratorAction";
import type { ModeratorPoolData } from "./ModeratorPoolScreen";

interface PanelProps {
  userId: string;
  data: ModeratorPoolData;
  onChanged: () => Promise<void>;
}

/** Status, invite code, bond, deadline and the pool-level actions. */
export function PoolOverviewPanel({ userId, data, onChanged }: PanelProps) {
  const { pool } = data;
  const [inviteCode, setInviteCode] = useState<string | null>(pool.inviteCode);
  const [topUp, setTopUp] = useState(0);
  const finished = pool.status === "COMPLETED" || pool.status === "CANCELLED" || pool.status === "ARCHIVED";
  const forming = pool.status === "FORMING";


  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardHeader icon={undefined} title="Overview" />
        <Badge>{pool.status.toLowerCase()}</Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <ListRow label="Members" value={`${pool.currentMemberCount} of ${pool.maxMembers}`} />
        <ListRow label="Pending requests" value={String(pool.pendingRequestCount)} />
        <ListRow label="Daily contribution" value={formatGHS(pool.contributionAmount)} />
        <ListRow label="Cycle" value={`${pool.currentCycle} of ${pool.totalCycles}`} />
        <ListRow label="Bond" value={pool.bond ? `${formatGHS(pool.bond.remaining)} · ${pool.bond.status.toLowerCase()}` : "—"} />
        {forming && <ListRow label="Forming deadline" value={pool.formingDeadline ? new Date(pool.formingDeadline).toLocaleDateString("en-GB") : "—"} />}
      </div>

      <div className="flex flex-col gap-2 rounded-2xl bg-sb-surface-2 p-4">
        <p className="text-[12px] text-sb-ink-2">Invite code</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[22px] font-bold tracking-[0.2em] text-sb-ink">{inviteCode ?? "—"}</p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!inviteCode}
              onClick={() => inviteCode && void navigator.clipboard?.writeText(inviteCode)}
              className="min-h-10 rounded-full"
            >
              <Copy aria-hidden="true" className="size-4" /> Copy
            </Button>
            <ReasonDialog
              trigger={
                <Button type="button" variant="outline" disabled={finished} className="min-h-10 rounded-full">
                  <RefreshCw aria-hidden="true" className="size-4" /> New code
                </Button>
              }
              title="Replace the invite code?"
              description="The current code stops working straight away. Share the new one with people you want to invite."
              confirmLabel="Replace code"
              showReason={false}
              onConfirm={() =>
                runModeratorAction("Invite code replaced", async () => {
                  const result = await regenerateInviteCode(userId, pool.id);
                  setInviteCode(result.code);
                }).then((ok) => {
                  if (ok) void onChanged();
                  return ok;
                })
              }
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-sb-line pt-5">
        <p className="text-[14px] font-semibold text-sb-ink">Top up the bond</p>
        <div className="flex flex-wrap items-center gap-3">
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            aria-label="Top-up amount in GHS"
            value={topUp || ""}
            onChange={(event) => setTopUp(Number(event.target.value))}
            className="h-11 w-40 rounded-xl"
          />
          <Button
            type="button"
            disabled={!(topUp > 0) || finished}
            onClick={() =>
              runModeratorAction("Bond topped up", () => topUpBond(userId, pool.id, topUp)).then((ok) => {
                if (ok) void onChanged();
              })
            }
            className="min-h-11 rounded-full bg-sb-brand-800 px-5 text-white hover:bg-sb-brand-700"
          >
            Add to bond
          </Button>
        </div>
        {pool.status === "PAUSED" && (
          <p className="text-[12px] text-sb-ink-2">A paused pool resumes once the bond covers every missed day.</p>
        )}
      </div>

      {forming && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sb-line pt-5">
          <div>
            <p className="text-[14px] font-semibold text-sb-ink">Extend the forming deadline</p>
            <p className="text-[12px] text-sb-ink-2">You can extend it once while the pool is forming.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              runModeratorAction("Deadline extended", () => extendFormingDeadline(userId, pool.id)).then((ok) => {
                if (ok) void onChanged();
              })
            }
            className="min-h-10 rounded-full"
          >
            Extend deadline
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sb-line pt-5">
        <div>
          <p className="text-[14px] font-semibold text-sb-danger">Cancel this pool</p>
          <p className="text-[12px] text-sb-ink-2">Members are notified and their reserves are released. A reason is required.</p>
        </div>
        <ReasonDialog
          trigger={
            <Button type="button" variant="outline" disabled={finished} className="min-h-10 rounded-full border-sb-danger/40 text-sb-danger hover:bg-sb-danger-tint">
              Cancel pool
            </Button>
          }
          title="Cancel this pool?"
          description="Members lose their place in the pool. This cannot be undone."
          confirmLabel="Cancel pool"
          reasonRequired
          destructive
          onConfirm={(reason) =>
            runModeratorAction("Pool cancelled", () => cancelGroupPool(userId, pool.id, reason)).then((ok) => {
              if (ok) void onChanged();
              return ok;
            })
          }
        />
      </div>
    </Card>
  );
}
