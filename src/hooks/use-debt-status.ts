"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { groupPoolsEnabled } from "@/lib/featureFlags";
import { useGroupPoolService } from "@/services/groupPoolService";

export interface DebtStatus {
  /** null until loaded (or when the check failed: then let the server's gate decide). */
  inDebt: boolean | null;
  platformOwed: number;
  groupOwed: number;
  total: number;
  reload: () => void;
}

/**
 * Whether the user owes anything (platform or group). While they do, the backend sets their pool
 * limit to 0 (DR-05, GP-56), so join screens block up front instead of letting the request fail.
 */
export function useDebtStatus(userId: string, ready: boolean): DebtStatus {
  const groupService = useGroupPoolService();
  const [state, setState] = useState<Omit<DebtStatus, "reload">>({ inDebt: null, platformOwed: 0, groupOwed: 0, total: 0 });

  const reload = useCallback(() => {
    if (!ready) return;
    Promise.all([
      api.getUserCheckingAccount(userId).then((res) => (res.success ? Number(res.checkingAccount?.amountOwedBalance ?? 0) : null)),
      groupPoolsEnabled ? groupService.getMyDebts(userId).then((d) => d.totalOutstanding) : Promise.resolve(0),
    ]).then(
      ([platformOwed, groupOwed]) => {
        if (platformOwed === null) return;
        const total = platformOwed + groupOwed;
        setState({ inDebt: total > 0, platformOwed, groupOwed, total });
      },
      () => {}
    );
  }, [ready, userId, groupService]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload };
}
