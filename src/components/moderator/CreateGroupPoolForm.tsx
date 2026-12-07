"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/session";
import { toast } from "sonner";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/use-current-user";
import { isDevMode } from "@/lib/dev";
import { createGroupPool, type GroupPoolDraft, type PayoutOrderType } from "@/services/moderatorService";

const ORDER_OPTIONS: { value: PayoutOrderType; label: string; hint: string }[] = [
  { value: "RANDOM", label: "Random", hint: "Payout order is drawn at random when the pool starts." },
  { value: "SENIORITY", label: "Seniority", hint: "Members are paid in the order they joined." },
  { value: "MANUAL", label: "Manual", hint: "You set the payout order before the pool starts." },
];

const EMPTY_DRAFT: GroupPoolDraft = {
  name: "",
  description: "",
  rulesText: "",
  contributionAmount: 0,
  maxMembers: 0,
  payoutIntervalDays: 0,
  payoutOrderType: "SENIORITY",
  moderatorParticipates: false,
};

/** Creates a group pool. Limits come from the platform policy, so the server's rule messages are shown as-is. */
export function CreateGroupPoolForm() {
  const router = useRouter();
  const { userId, isLoaded } = useAuth();
  const { dbUserId } = useCurrentUser();
  const [draft, setDraft] = useState<GroupPoolDraft>(EMPTY_DRAFT);
  const [problems, setProblems] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  /** Updates one field of the draft. */
  const set = <K extends keyof GroupPoolDraft>(key: K, value: GroupPoolDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  /** Sends the draft and opens the new pool on success. */
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isLoaded || (!userId && !isDevMode())) return;
    const found: string[] = [];
    if (draft.name.trim().length === 0) found.push("Give the pool a name.");
    if (!(draft.contributionAmount > 0)) found.push("Enter the daily contribution amount.");
    if (!(draft.maxMembers > 0)) found.push("Enter the maximum number of members.");
    if (!(draft.payoutIntervalDays > 0)) found.push("Enter how many days between payouts.");
    setProblems(found);
    if (found.length > 0) return;

    setSubmitting(true);
    try {
      const created = await createGroupPool(dbUserId, {
        ...draft,
        name: draft.name.trim(),
        description: draft.description?.trim() || undefined,
        rulesText: draft.rulesText?.trim() || undefined,
      });
      toast.success("Pool created", { description: `Invite code ${created.inviteCode}` });
      router.replace(`/manage/group-pools/${created.id}`);
    } catch (cause) {
      setProblems([cause instanceof Error ? cause.message : "Could not create the pool."]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="pool-name" label="Pool name" className="sm:col-span-2">
          <Input id="pool-name" value={draft.name} onChange={(event) => set("name", event.target.value)} maxLength={80} />
        </Field>
        <Field id="pool-description" label="Description (optional)" className="sm:col-span-2">
          <Textarea id="pool-description" value={draft.description} onChange={(event) => set("description", event.target.value)} rows={3} />
        </Field>
        <Field id="pool-rules" label="Rules (optional)" className="sm:col-span-2">
          <Textarea id="pool-rules" value={draft.rulesText} onChange={(event) => set("rulesText", event.target.value)} rows={4} />
        </Field>
        <Field id="pool-amount" label="Daily contribution (GHS)">
          <Input
            id="pool-amount"
            type="number"
            inputMode="decimal"
            min={0}
            value={draft.contributionAmount || ""}
            onChange={(event) => set("contributionAmount", Number(event.target.value))}
          />
        </Field>
        <Field id="pool-members" label="Maximum members">
          <Input
            id="pool-members"
            type="number"
            inputMode="numeric"
            min={0}
            value={draft.maxMembers || ""}
            onChange={(event) => set("maxMembers", Number(event.target.value))}
          />
        </Field>
        <Field id="pool-interval" label="Days between payouts" hint="Only the intervals the platform allows will be accepted.">
          <Input
            id="pool-interval"
            type="number"
            inputMode="numeric"
            min={0}
            value={draft.payoutIntervalDays || ""}
            onChange={(event) => set("payoutIntervalDays", Number(event.target.value))}
          />
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-[14px] font-semibold text-sb-ink">Payout order</legend>
          {ORDER_OPTIONS.map((option) => (
            <label key={option.value} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-sb-line bg-sb-surface p-3">
              <input
                type="radio"
                name="payout-order"
                value={option.value}
                checked={draft.payoutOrderType === option.value}
                onChange={() => set("payoutOrderType", option.value)}
                className="mt-1 accent-sb-brand-600"
              />
              <span>
                <span className="block text-[14px] font-medium text-sb-ink">{option.label}</span>
                <span className="block text-[12px] text-sb-ink-2">{option.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </div>

      <label className="flex items-start gap-3 text-[14px] text-sb-ink">
        <input
          type="checkbox"
          checked={draft.moderatorParticipates}
          onChange={(event) => set("moderatorParticipates", event.target.checked)}
          className="mt-1 accent-sb-brand-600"
        />
        <span>
          I will also take a payout slot in this pool
          <span className="block text-[12px] text-sb-ink-2">Your entry fee is paid on top of the bond when you create the pool.</span>
        </span>
      </label>

      {problems.length > 0 && (
        <div role="alert" className="rounded-2xl border border-sb-danger/30 bg-sb-danger-tint p-4">
          <ul className="flex list-disc flex-col gap-1 pl-5 text-[14px] text-sb-danger">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      )}

      <Button type="submit" disabled={submitting} className="min-h-12 rounded-full bg-sb-brand-800 text-white hover:bg-sb-brand-700">
        {submitting ? <><LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Creating…</> : "Create pool"}
      </Button>
    </form>
  );
}

/** Labelled form field with an optional hint. */
function Field({ id, label, hint, className, children }: { id: string; label: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`flex flex-col gap-2 ${className ?? ""}`}>
      <label htmlFor={id} className="text-[14px] font-semibold text-sb-ink">
        {label}
      </label>
      {children}
      {hint && <p className="text-[12px] text-sb-ink-2">{hint}</p>}
    </div>
  );
}
