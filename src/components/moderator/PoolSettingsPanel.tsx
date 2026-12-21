"use client";

import { useState } from "react";
import { Card, CardHeader, EmptyNote } from "@/components/ds";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { updateGroupPool } from "@/services/moderatorService";
import { runModeratorAction } from "./runModeratorAction";
import type { ModeratorPoolData } from "./ModeratorPoolScreen";

interface PanelProps {
  userId: string;
  data: ModeratorPoolData;
  onChanged: () => Promise<void>;
}

/** Edits the pool name and description. The backend allows nothing else, and only while the pool is forming. */
export function PoolSettingsPanel({ userId, data, onChanged }: PanelProps) {
  const { pool } = data;
  const [name, setName] = useState(pool.name ?? "");
  const [description, setDescription] = useState((pool as { description?: string | null }).description ?? "");
  const [saving, setSaving] = useState(false);
  const editable = pool.status === "FORMING";

  /** Saves the name and description. */
  const save = async () => {
    setSaving(true);
    const ok = await runModeratorAction("Pool settings saved", () =>
      updateGroupPool(userId, pool.id, { name: name.trim(), description: description.trim() }),
    );
    setSaving(false);
    if (ok) await onChanged();
  };

  return (
    <Card className="flex flex-col gap-5">
      <CardHeader icon={undefined} title="Name and description" />
      {!editable ? (
        <EmptyNote>Settings can only be changed while the pool is forming.</EmptyNote>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label className="flex flex-col gap-2 text-[14px] font-semibold text-sb-ink">
            Pool name
            <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} className="h-11 rounded-xl font-normal" />
          </label>
          <label className="flex flex-col gap-2 text-[14px] font-semibold text-sb-ink">
            Description
            <Textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} className="rounded-xl font-normal" />
          </label>
          <p className="text-[12px] text-sb-ink-2">The contribution amount, members, payout order and rules are fixed once the pool is created.</p>
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={saving || name.trim().length === 0}
              className="min-h-11 rounded-full bg-sb-brand-800 px-5 text-white hover:bg-sb-brand-700"
            >
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
