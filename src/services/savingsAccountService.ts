"use client";

import { backendFetch } from "@/lib/backend-fetch";

/** Savings account as the backend returns it from /getUserSavingsAccount. */
export interface SavingsAccountSummary {
  accountNumber: string;
  currency: string;
  availableBalance: number;
  ledgerBalance: number;
  lockedBalance: number;
  interestRate: number;
  minimumBalance: number | null;
  accountStatus: string;
}

/** Loads the signed-in user's savings account summary. */
export async function getSavingsAccount(userId: string): Promise<SavingsAccountSummary> {
  const body = await backendFetch<{ success?: boolean; savingsAccount?: SavingsAccountSummary }>(
    `/getUserSavingsAccount/${userId}`,
  );
  if (!body.savingsAccount) throw new Error("The server did not return your savings account");
  return body.savingsAccount;
}
