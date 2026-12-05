"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/session";
import { CheckCircle2, Clock, FileText, ShieldAlert, Users } from "lucide-react";
import { Badge, Card, CardHeader, EmptyNote, LinkButton, PageHeading, Skeleton } from "@/components/ds";
import { useCurrentUser } from "@/hooks/use-current-user";
import { isDevMode } from "@/lib/dev";
import type { ModeratorApplicationStatus } from "@/lib/api";
import { getModeratorApplication } from "@/services/moderatorService";
import { ModeratorApplicationForm } from "./ModeratorApplicationForm";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; application: ModeratorApplicationStatus }
  | { status: "error"; message: string };

const STATE_LABELS: Record<ModeratorApplicationStatus["status"], { label: string; tone: "neutral" | "success" | "warning" | "danger" }> = {
  NONE: { label: "Not applied", tone: "neutral" },
  PENDING: { label: "Under review", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Not approved", tone: "danger" },
  SUSPENDED: { label: "Suspended", tone: "danger" },
  REVOKED: { label: "Revoked", tone: "danger" },
};

/** Moderator application: status, eligibility, the document form, and what happens next. */
export function ModeratorApplicationScreen() {
  const { userId, isLoaded } = useAuth();
  const { dbUserId } = useCurrentUser();
  const [state, setState] = useState<LoadState>({ status: "loading" });

  /** Loads the application status; the form calls this again after a submit. */
  const load = useCallback(async () => {
    try {
      const application = await getModeratorApplication(dbUserId);
      setState({ status: "ready", application });
    } catch (cause) {
      setState({ status: "error", message: cause instanceof Error ? cause.message : "Could not load your application." });
    }
  }, [dbUserId]);

  useEffect(() => {
    if (!isLoaded || (!userId && !isDevMode())) return;
    // Loads once the signed-in user is known; the status is then shown from the fetch result.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [isLoaded, userId, load]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeading eyebrow="Manage" title="Become a moderator" subtitle="Run your own group savings pools for your community." />
      {state.status === "loading" && <ApplicationSkeleton />}
      {state.status === "error" && (
        <Card>
          <EmptyNote>{state.message}</EmptyNote>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                setState({ status: "loading" });
                void load();
              }}
              className="inline-flex min-h-10 items-center rounded-full border border-sb-line px-4 text-[14px] font-semibold text-sb-ink hover:bg-sb-surface-2"
            >
              Try again
            </button>
          </div>
        </Card>
      )}
      {state.status === "ready" && <ApplicationContent application={state.application} userId={dbUserId} onChanged={load} />}
    </div>
  );
}

/** Placeholder while the status loads. */
function ApplicationSkeleton() {
  return (
    <Card className="flex flex-col gap-3" >
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-4 w-72" />
      <Skeleton className="h-32 w-full" />
    </Card>
  );
}

/** Content for each application state. */
function ApplicationContent({
  application,
  userId,
  onChanged,
}: {
  application: ModeratorApplicationStatus;
  userId: string;
  onChanged: () => void;
}) {
  const stateLabel = STATE_LABELS[application.status];
  return (
    <>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardHeader icon={Users} title="Your application" boxedIcon />
          <Badge tone={stateLabel.tone}>{stateLabel.label}</Badge>
        </div>
        {application.decisionReason && (application.status === "REJECTED" || application.status === "SUSPENDED" || application.status === "REVOKED") && (
          <p className="rounded-2xl bg-sb-danger-tint p-4 text-[14px] text-sb-danger">Reason: {application.decisionReason}</p>
        )}
        {application.status === "APPROVED" && (
          <ApprovedPanel maxPools={application.maxConcurrentModeratedPools} />
        )}
        {application.status === "PENDING" && (
          <p className="flex items-start gap-3 text-[15px] text-sb-ink-2">
            <Clock aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-sb-amber" />
            We are reviewing your documents. You will be notified when a decision is made.
          </p>
        )}
        {application.status === "PENDING" && application.documents.length > 0 && (
          <ul className="flex flex-col gap-2 border-t border-sb-line pt-4">
            {application.documents.map((doc) => (
              <li key={doc.kind} className="flex items-center gap-3 text-[14px] text-sb-ink">
                <FileText aria-hidden="true" className="size-4 text-sb-ink-2" />
                <span className="min-w-0 truncate">{doc.originalName ?? doc.kind}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {application.eligibility && !application.eligibility.eligible && (
        <Card className="flex flex-col gap-3">
          <CardHeader icon={ShieldAlert} title="Before you can apply" boxedIcon />
          <ul className="flex list-disc flex-col gap-2 pl-5 text-[14px] text-sb-ink-2">
            {application.eligibility.failures.map((failure) => (
              <li key={failure.code}>{failure.message}</li>
            ))}
          </ul>
        </Card>
      )}

      {!application.applicationsOpen && (
        <Card>
          <EmptyNote>Moderator applications are closed at the moment. Check back later.</EmptyNote>
        </Card>
      )}

      {application.canApply && (
        <Card className="flex flex-col gap-6">
          <CardHeader icon={FileText} title="Apply to moderate" boxedIcon />
          <ModeratorApplicationForm userId={userId} application={application} onSubmitted={onChanged} />
        </Card>
      )}
    </>
  );
}

/** Approved state: what the moderator can now do, with a link to their pools. */
function ApprovedPanel({ maxPools }: { maxPools: number | null }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-start gap-3 text-[15px] text-sb-ink-2">
        <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-sb-brand-600" />
        You can create and run group pools.{maxPools ? ` You can moderate up to ${maxPools} pools at a time.` : ""}
      </p>
      <LinkButton href="/manage/group-pools" variant="primary" trailingArrow className="self-start">
        Open moderator console
      </LinkButton>
    </div>
  );
}
