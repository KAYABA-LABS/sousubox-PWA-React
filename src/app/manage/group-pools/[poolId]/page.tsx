"use client";

import { useParams } from "next/navigation";
import { ModeratorPoolScreen } from "@/components/moderator/ModeratorPoolScreen";

/** /manage/group-pools/[poolId] — one pool the signed-in moderator runs. */
export default function ModeratorPoolPage() {
  const params = useParams<{ poolId: string }>();
  return <ModeratorPoolScreen poolId={params.poolId} />;
}
