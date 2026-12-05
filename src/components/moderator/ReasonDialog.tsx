"use client";

import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface ReasonDialogProps {
  trigger: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  /** When true the reason must be filled in before the action can run. */
  reasonRequired?: boolean;
  /** Set false for plain confirmations that need no reason. */
  showReason?: boolean;
  /** Runs the action with the typed reason (empty string when none was given). Resolve true on success to close the dialog. */
  onConfirm: (reason: string) => Promise<boolean> | boolean;
  destructive?: boolean;
  disabled?: boolean;
}

/** Confirmation dialog with an optional reason field, used for moderator actions. */
export function ReasonDialog({
  trigger,
  title,
  description,
  confirmLabel,
  reasonRequired = false,
  showReason = true,
  onConfirm,
  destructive = false,
  disabled = false,
}: ReasonDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const blocked = pending || (reasonRequired && reason.trim().length === 0);

  /** Runs the action; the dialog closes only when it reports success, so a failure keeps the reason. */
  const confirm = async () => {
    setPending(true);
    try {
      const ok = await onConfirm(reason.trim());
      if (ok) {
        setReason("");
        setOpen(false);
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild disabled={disabled}>
        {trigger}
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-2xl border-sb-line bg-sb-surface text-sb-ink">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-sb-ink-2">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {showReason && (
          <label className="flex flex-col gap-2 text-[13px] font-medium text-sb-ink">
            Reason{reasonRequired ? "" : " (optional)"}
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              className="rounded-xl border-sb-line bg-sb-surface-2 text-sb-ink"
            />
          </label>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full" disabled={pending}>
            Back
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault();
              if (!blocked) void confirm();
            }}
            disabled={blocked}
            className={cn(
              "rounded-full",
              destructive ? "bg-sb-danger text-white hover:bg-sb-danger/90" : "bg-sb-brand-800 text-white hover:bg-sb-brand-700",
            )}
          >
            {pending ? "Working…" : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
