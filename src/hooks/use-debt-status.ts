"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { groupPoolService } from "@/services/groupPoolService";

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
  const [state, setState] = useState<Omit<DebtStatus, "reload">>({ inDebt: null, platformOwed: 0, groupOwed: 0, total: 0 });

  const reload = useCallback(() => {
    if (!ready || !userId) return;
    Promise.all([
      api.getUserCheckingAccount(userId).then((res) => (res.success ? Number(res.checkingAccount?.amountOwedBalance ?? 0) : null)),
      groupPoolService.getMyGroupPoolDebts(userId).then((d) => d.totalOutstanding, () => 0),
    ]).then(
      ([platformOwed, groupOwed]) => {
        if (platformOwed === null) return;
        const total = platformOwed + groupOwed;
        setState({ inDebt: total > 0, platformOwed, groupOwed, total });
      },
      () => {}
    );
  }, [ready, userId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload };
}
