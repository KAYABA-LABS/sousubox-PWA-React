"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, X } from "lucide-react";
import { Badge, Card, CardHeader, EmptyNote, ListRow } from "@/components/ds";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatTimeAgo } from "@/lib/notification-presentation";
import {
  approveJoinRequest,
  rejectJoinRequest,
  removeMember,
  setManualPayoutOrder,
  type ModeratorJoinRequest,
} from "@/services/moderatorService";
import { ReasonDialog } from "./ReasonDialog";
import { runModeratorAction } from "./runModeratorAction";
import type { ModeratorPoolData } from "./ModeratorPoolScreen";

interface PanelProps {
  userId: string;
  data: ModeratorPoolData;
  onChanged: () => Promise<void>;
}

/** Anyone shown in these lists: a join requester or an active member. */
type Person = { userId: string; user: ModeratorJoinRequest["user"] };

/** Display name for a person, falling back to the username. */
function nameOf(person: Person): string {
  const full = `${person.user?.firstName ?? ""} ${person.user?.lastName ?? ""}`.trim();
  return full || person.user?.username || "Member";
}

/** Initials for an avatar fallback. */
function initialsFor(person: Person): string {
  const parts = nameOf(person).split(" ").filter(Boolean);
  return (parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "");
}

/** Small avatar showing the person's photo, or initials when there is none. */
function PersonAvatar({ person }: { person: Person }) {
  return (
    <Avatar className="size-10">
      {person.user?.photoUrl && <AvatarImage src={person.user.photoUrl} alt="" />}
      <AvatarFallback className="bg-sb-tint text-[12px] font-bold text-sb-brand-700">{initialsFor(person).toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}

/** Pending requests with approve and reject, the active members, and the manual payout order. */
export function JoinRequestsPanel({ userId, data, onChanged }: PanelProps) {
  const { pool, requests } = data;
  const pending = requests.filter((request) => request.status === "PENDING");
  const awaitingPayment = requests.filter((request) => request.status === "APPROVED" || request.status === "AWAITING_FUNDS");
  // Membership comes from the members endpoint: a removed or departed member keeps a JOINED request.
  const members: Person[] = data.members.map((member) => ({ userId: member.user?.id ?? member.id, user: member.user }));
  const manualOrder = pool.payoutOrderType === "MANUAL";

  return (
    <Card className="flex flex-col gap-5">
      <CardHeader icon={undefined} title={`Join requests (${pending.length})`} />

      {pending.length === 0 ? (
        <EmptyNote>No one is waiting for a decision.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3">
          {pending.map((request) => (
            <li key={request.id} className="flex flex-col gap-3 rounded-2xl border border-sb-line p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <PersonAvatar person={request} />
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-sb-ink">{nameOf(request)}</p>
                  <p className="text-[12px] text-sb-ink-2">
                    @{request.user?.username ?? "unknown"} · requested {formatTimeAgo(request.createdAt)}
                    {request.user?.stats && ` · reputation ${request.user.stats.reputationScore}`}
                  </p>
                  {request.note && <p className="mt-1 text-[13px] text-sb-ink-2">“{request.note}”</p>}
                  {request.autoChargeConsent !== true && <p className="mt-1 text-[12px] text-sb-amber">Auto-charge not agreed</p>}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  type="button"
                  onClick={() =>
                    runModeratorAction("Request approved", () => approveJoinRequest(userId, request.id)).then((ok) => {
                      if (ok) void onChanged();
                      return ok;
                    })
                  }
                  className="min-h-10 gap-1.5 rounded-full bg-sb-brand-800 px-4 text-white hover:bg-sb-brand-700"
                >
                  <Check aria-hidden="true" className="size-4" /> Approve
                </Button>
                <ReasonDialog
                  trigger={
                    <Button type="button" variant="outline" className="min-h-10 gap-1.5 rounded-full">
                      <X aria-hidden="true" className="size-4" /> Reject
                    </Button>
                  }
                  title={`Reject ${nameOf(request)}?`}
                  description="They can request to join again later. Add a reason if it helps them understand the decision."
                  confirmLabel="Reject request"
                  destructive
                  onConfirm={(reason) =>
                    runModeratorAction("Request rejected", () => rejectJoinRequest(userId, request.id, reason || undefined)).then((ok) => {
                      if (ok) void onChanged();
                      return ok;
                    })
                  }
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      {awaitingPayment.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-sb-line pt-4">
          <p className="text-[13px] font-semibold text-sb-ink">Approved, waiting for payment</p>
          {awaitingPayment.map((request) => (
            <ListRow key={request.id} label={nameOf(request)} value={<Badge tone="warning">{request.status === "AWAITING_FUNDS" ? "Needs funds" : "Approved"}</Badge>} />
          ))}
        </div>
      )}

      <MembersList userId={userId} poolId={pool.id} members={members} manualOrder={manualOrder} onChanged={onChanged} />
    </Card>
  );
}

/** Joined members with remove, and the manual payout order when the pool uses it. */
function MembersList({
  userId,
  poolId,
  members,
  manualOrder,
  onChanged,
}: {
  userId: string;
  poolId: string;
  members: Person[];
  manualOrder: boolean;
  onChanged: () => Promise<void>;
}) {
  // Unsaved reordering is kept as ids; the shown order follows the server list until then.
  const [draftIds, setDraftIds] = useState<string[] | null>(null);
  const dirty = draftIds !== null;
  const order = useMemo(() => {
    if (!draftIds) return members;
    const byId = new Map(members.map((member) => [member.userId, member]));
    return draftIds.map((id) => byId.get(id)).filter((member): member is Person => Boolean(member));
  }, [members, draftIds]);

  /** Moves a member one place up or down the order. */
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    const ids = order.map((member) => member.userId);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setDraftIds(ids);
  };

  return (
    <div className="flex flex-col gap-3 border-t border-sb-line pt-4">
      <p className="text-[13px] font-semibold text-sb-ink">Members ({members.length})</p>
      {members.length === 0 ? (
        <EmptyNote>No members have joined yet.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-2">
          {order.map((member, index) => (
            <li key={member.userId} className="flex items-center gap-3 rounded-2xl border border-sb-line p-3">
              {manualOrder && (
                <span className="w-6 text-center text-[13px] font-semibold text-sb-ink-2 tabular-nums">{index + 1}</span>
              )}
              <PersonAvatar person={member} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium text-sb-ink">{nameOf(member)}</p>
                <p className="text-[12px] text-sb-ink-2">@{member.user?.username ?? "unknown"}</p>
              </div>
              {manualOrder && (
                <div className="flex gap-1">
                  <button type="button" aria-label={`Move ${nameOf(member)} up`} onClick={() => move(index, -1)} disabled={index === 0} className="grid size-9 place-items-center rounded-full hover:bg-sb-surface-2 disabled:opacity-40">
                    <ArrowUp aria-hidden="true" className="size-4" />
                  </button>
                  <button type="button" aria-label={`Move ${nameOf(member)} down`} onClick={() => move(index, 1)} disabled={index === order.length - 1} className="grid size-9 place-items-center rounded-full hover:bg-sb-surface-2 disabled:opacity-40">
                    <ArrowDown aria-hidden="true" className="size-4" />
                  </button>
                </div>
              )}
              {/* A moderator cannot remove themselves from their own pool. */}
              {member.userId !== userId && (
                <ReasonDialog
                  trigger={
                    <Button type="button" variant="outline" className="min-h-9 rounded-full text-[13px] text-sb-danger">
                      Remove
                    </Button>
                  }
                  title={`Remove ${nameOf(member)}?`}
                  description="They leave the pool and their contributions and reserves are handled under the pool rules."
                  confirmLabel="Remove member"
                  destructive
                  onConfirm={(reason) =>
                    runModeratorAction("Member removed", () => removeMember(userId, poolId, member.userId, reason || undefined)).then((ok) => {
                      if (ok) void onChanged();
                      return ok;
                    })
                  }
                />
              )}
            </li>
          ))}
        </ul>
      )}

      {manualOrder && members.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12px] text-sb-ink-2">Members see the new order and must accept it if it changes.</p>
          <Button
            type="button"
            disabled={!dirty}
            onClick={() =>
              runModeratorAction("Payout order saved", () => setManualPayoutOrder(userId, poolId, order.map((m) => m.userId))).then((ok) => {
                if (ok) {
                  setDraftIds(null);
                  void onChanged();
                }
                return ok;
              })
            }
            className="min-h-10 rounded-full bg-sb-brand-800 px-4 text-white hover:bg-sb-brand-700"
          >
            Save payout order
          </Button>
        </div>
      )}
    </div>
  );
}
