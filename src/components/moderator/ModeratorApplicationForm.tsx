"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FileUp, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { submitModeratorApplication } from "@/services/moderatorService";
import type { ModeratorApplicationStatus, ModeratorDocumentKind } from "@/lib/api";

/** File types the backend accepts for moderator documents. */
const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const MAX_BYTES = 10 * 1024 * 1024;

type DocumentFiles = Partial<Record<ModeratorDocumentKind, File>>;

/** Checks every required document is present and within the backend's type and size limits. */
function validateFiles(
  required: ModeratorApplicationStatus["requiredDocuments"],
  files: DocumentFiles,
): string[] {
  const problems: string[] = [];
  for (const doc of required) {
    const file = files[doc.kind];
    if (!file) {
      problems.push(`Add ${doc.label.toLowerCase()}.`);
      continue;
    }
    if (!ACCEPTED_TYPES.includes(file.type)) problems.push(`${file.name}: use a PDF or image file.`);
    if (file.size > MAX_BYTES) problems.push(`${file.name}: must be 10 MB or smaller.`);
  }
  return problems;
}

interface ModeratorApplicationFormProps {
  userId: string;
  application: ModeratorApplicationStatus;
  onSubmitted: () => void;
}

/** Motivation plus one file per required document, sent as multipart form data. */
export function ModeratorApplicationForm({ userId, application, onSubmitted }: ModeratorApplicationFormProps) {
  const [motivation, setMotivation] = useState("");
  const [files, setFiles] = useState<DocumentFiles>({});
  const [problems, setProblems] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  /** Stores the chosen file for one document kind. */
  const chooseFile = (kind: ModeratorDocumentKind, file: File | undefined) => {
    setFiles((current) => ({ ...current, [kind]: file }));
  };

  /** Validates locally, then submits. The backend re-checks every rule. */
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validateFiles(application.requiredDocuments, files);
    setProblems(found);
    if (found.length > 0) return;

    const form = new FormData();
    if (motivation.trim()) form.append("motivation", motivation.trim());
    for (const doc of application.requiredDocuments) {
      const file = files[doc.kind];
      if (file) form.append(doc.field, file, file.name);
    }

    setSubmitting(true);
    try {
      await submitModeratorApplication(userId, form);
      toast.success("Application submitted", { description: "We will review it and let you know." });
      onSubmitted();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Try again.";
      setProblems([message]);
      toast.error("Could not submit your application");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor="moderator-motivation" className="text-[14px] font-semibold text-sb-ink">
          Why do you want to moderate? <span className="font-normal text-sb-ink-2">(optional)</span>
        </label>
        <Textarea
          id="moderator-motivation"
          value={motivation}
          onChange={(event) => setMotivation(event.target.value)}
          rows={4}
          placeholder="Tell us about the community you want to organise."
          className="rounded-2xl border-sb-line bg-sb-surface text-sb-ink"
        />
      </div>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-[14px] font-semibold text-sb-ink">Documents</legend>
        {application.requiredDocuments.map((doc) => {
          const chosen = files[doc.kind];
          const inputId = `moderator-doc-${doc.kind}`;
          return (
            <div key={doc.kind} className="rounded-2xl border border-sb-line bg-sb-surface p-4">
              <label htmlFor={inputId} className="block text-[14px] font-medium text-sb-ink">
                {doc.label}
              </label>
              <p className="mt-1 text-[12px] text-sb-ink-2">PDF or image, 10 MB or smaller.</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label
                  htmlFor={inputId}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-sb-line px-4 text-[13px] font-semibold text-sb-ink hover:bg-sb-surface-2 focus-within:outline-2 focus-within:outline-sb-brand-500"
                >
                  <FileUp aria-hidden="true" className="size-4" /> {chosen ? "Replace file" : "Choose file"}
                </label>
                <span className="min-w-0 truncate text-[13px] text-sb-ink-2">{chosen ? chosen.name : "No file chosen"}</span>
                <input
                  id={inputId}
                  type="file"
                  accept={ACCEPTED_TYPES.join(",")}
                  onChange={(event) => chooseFile(doc.kind, event.target.files?.[0])}
                  className="sr-only"
                />
              </div>
            </div>
          );
        })}
      </fieldset>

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
        {submitting ? <><LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Submitting…</> : "Submit application"}
      </Button>
    </form>
  );
}
