"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Lock } from "lucide-react";
import { toast } from "sonner";
import { useDatabaseUserId } from "@/hooks/use-database-user-id";
import { useModeratorAreaStatus } from "@/hooks/use-moderator-ping";
import { useGroupPoolService } from "@/services/groupPoolService";
import { resolveGroupPoolError, type ResolvedGroupPoolError } from "@/lib/groupPoolErrors";
import { groupPoolCopy } from "@/lib/copy/groupPools";
import { poolEditSchema, toUpdateBody, type PoolEditValues } from "@/lib/groupPoolForm";
import type { ModeratedPool } from "@/lib/api";
import { GateSheet } from "@/components/group-pools/GateSheet";
import { ConfigErrorsList, EditableBasicsFields } from "@/components/group-pools/PoolConfigFields";
import {
  GPCard,
  GPFullPageLoader,
  GPFullPageMessage,
  GPPageHeader,
  GPPrimaryButton,
  GPSecondaryButton,
} from "@/components/group-pools/ui";

interface Loaded {
  pool: ModeratedPool;
  initial: PoolEditValues;
}

export default function EditPoolPage() {
  const router = useRouter();
  const poolId = useParams().id as string;
  const { userId, ready } = useDatabaseUserId();
  const service = useGroupPoolService();
  useModeratorAreaStatus();
  const [loaded, setLoaded] = useState<Loaded | null | undefined>(undefined);

  const load = useCallback(() => {
    if (!ready) return;
    Promise.all([service.getModeratedPools(userId), service.getPoolDetails(poolId).catch(() => null)]).then(
      ([pools, details]) => {
        const pool = pools.find((p) => p.id === poolId);
        if (!pool) return setLoaded(null);
        setLoaded({
          pool,
          initial: {
            name: pool.name,
            description: (details?.description as string | null | undefined) ?? "",
          },
        });
      },
      (err) => {
        toast.error(resolveGroupPoolError(err).message);
        setLoaded(null);
      }
    );
  }, [ready, service, userId, poolId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loaded === undefined) return <GPFullPageLoader />;
  if (!loaded) {
    return (
      <GPFullPageMessage
        title="Pool Not Found"
        message="This pool doesn't exist or you don't moderate it."
        actionLabel="Back to my pools"
        onAction={() => router.push("/moderator")}
      />
    );
  }

  return (
    <EditPoolForm
      key={loaded.pool.status}
      pool={loaded.pool}
      initial={loaded.initial}
      userId={userId}
      editable={loaded.pool.status === "FORMING"}
    />
  );
}

function EditPoolForm({
  pool,
  initial,
  userId,
  editable: editableAtLoad,
}: {
  pool: ModeratedPool;
  initial: PoolEditValues;
  userId: string;
  editable: boolean;
}) {
  const router = useRouter();
  const service = useGroupPoolService();
  const form = useForm<PoolEditValues>({ resolver: zodResolver(poolEditSchema), defaultValues: initial, mode: "onTouched" });
  // Turns false if the pool starts while the page is open (POOL_NOT_FORMING).
  const [editable, setEditable] = useState(editableAtLoad);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [sheetError, setSheetError] = useState<ResolvedGroupPoolError | null>(null);
  const backToPool = () => router.push(`/moderator/pools/${pool.id}`);

  const save = form.handleSubmit(async (values) => {
    const body = toUpdateBody(initial, values);
    if (Object.keys(body).length === 0) {
      toast("Nothing to save");
      return;
    }
    setSaving(true);
    setErrors([]);
    try {
      await service.updatePool(userId, pool.id, body);
      toast.success("Pool updated");
      backToPool();
      return;
    } catch (err) {
      const error = resolveGroupPoolError(err);
      if (error.code === "FIELD_NOT_EDITABLE") {
        setErrors([error.message]);
      } else if (error.code === "INVALID_POOL_CONFIG") {
        setErrors(error.details?.length ? error.details : [error.message]);
      } else if (error.code === "POOL_NOT_FORMING") {
        setEditable(false);
        form.reset(initial);
        toast.error(error.message);
      } else if (error.treatment === "sheet") {
        setSheetError(error);
      } else {
        toast.error(error.message);
      }
    }
    setSaving(false);
  });

  return (
    <main id="main-content" role="main" className="min-h-screen bg-[#FBF6EF] dark:bg-[#0C0F14] flex flex-col pb-24 font-sans">
      <GPPageHeader eyebrow={editable ? "Edit pool" : "Pool details"} title={pool.name} onBack={backToPool} />
      <div className="flex-1 px-5 max-w-xl mx-auto w-full space-y-4">
        <div
          role="note"
          className={
            editable
              ? "flex items-start gap-2 rounded-xl bg-[#0D4F3C]/5 dark:bg-[#156B53]/10 border border-[#0D4F3C]/10 dark:border-[#156B53]/20 p-3 text-xs text-[#0C0F14] dark:text-gray-200"
              : "flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 p-3 text-xs text-amber-800 dark:text-amber-300"
          }
        >
          {editable ? <Info className="w-4 h-4 shrink-0 mt-0.5" /> : <Lock className="w-4 h-4 shrink-0 mt-0.5" />}
          <span>
            {editable ? (
              groupPoolCopy.edit.onlyNameAndDescription
            ) : (
              <>
                <strong className="block font-bold">{groupPoolCopy.edit.readOnlyTitle}</strong>
                {groupPoolCopy.edit.readOnlyNotForming}
              </>
            )}
          </span>
        </div>
        <ConfigErrorsList messages={errors} />
        <GPCard>
          <EditableBasicsFields form={form} disabled={!editable} />
        </GPCard>
        {editable ? (
          <GPPrimaryButton loading={saving} onClick={() => save()}>
            Save changes
          </GPPrimaryButton>
        ) : (
          <GPSecondaryButton onClick={backToPool}>Back to pool</GPSecondaryButton>
        )}
      </div>
      <GateSheet error={sheetError} onClose={() => setSheetError(null)} returnTo={`/moderator/pools/${pool.id}/edit`} />
    </main>
  );
}
