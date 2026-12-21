import { expect, test, type Page } from "@playwright/test";
import type { GroupPoolPreview } from "../src/lib/api";
import { fail, mockApi, ok } from "./mockApi";

const CODE = "ABCD2345";

const preview: GroupPoolPreview = {
  id: "gp-1",
  name: "Accra Market Women",
  description: null,
  rulesText: null,
  status: "FORMING",
  moderator: null,
  contributionAmount: 20,
  payoutIntervalDays: 7,
  payoutFrequencyLabel: "Weekly",
  grossPayoutAmount: 300,
  payoutAmount: 280,
  managementFeePercent: 5,
  totalCycles: 4,
  maxMembers: 4,
  currentMemberCount: 2,
  spotsRemaining: 2,
  joinAmount: 120,
  securityReserve: 100,
  joiningFee: 20,
  payoutOrderType: "RANDOM",
  manualOrder: [],
  latePenaltyRate: 0.05,
  contributionLifelines: 2,
  bond: { amount: 400, totalPoolValue: 2000, coveragePercent: 20, coverageMemberDays: 20 },
  debtVisibilityNotice: "Members can see who owes the pool.",
  myRequest: null,
};

/** The Pools screen's own lists, plus a balance and debts the test controls. */
async function poolsScreen(page: Page, { platformOwed = 0, groupDebt = 0, available = 500 } = {}) {
  const api = await mockApi(page);
  api.get(/^\/getUserActivePoolList\//, ok([]));
  api.get(/^\/getUserJoinedPoolsList\//, ok([]));
  api.get(/^\/getUserAvailablePoolsList\//, ok([]));
  api.get(/^\/groupPools\/myRequests\//, ok([]));
  api.get(/^\/groupPools\/myDebts\//, () =>
    ok({
      totalOutstanding: groupDebt,
      debts: groupDebt
        ? [
            {
              id: "d1",
              poolId: "gp-9",
              debtorUserId: "e2e-user",
              creditor: "BOND",
              principal: groupDebt,
              repaid: 0,
              outstanding: groupDebt,
              daysMissed: 3,
              writtenOff: null,
              createdAt: "2026-10-01T00:00:00.000Z",
              updatedAt: "2026-10-01T00:00:00.000Z",
              pool: { id: "gp-9", name: "Kumasi Traders", status: "ACTIVE" },
            },
          ]
        : [],
    })
  );
  api.get(/^\/getUserCheckingAccount\//, () => ({
    body: { success: true, checkingAccount: { availableBalance: available, lockedBalance: 0, amountOwedBalance: platformOwed } },
  }));
  api.get(/^\/groupPools\/preview\//, ok(preview));
  return api;
}

test.describe("Group pool extras", () => {
  test("a shared invite link opens the invite preview on Pools", async ({ page }) => {
    await poolsScreen(page);
    await page.goto(`/pools/join?code=${CODE.toLowerCase()}`);

    await expect(page).toHaveURL(new RegExp(`/pools\\?invite=${CODE}$`));
    await expect(page.getByLabel("Invite code")).toHaveValue(CODE);
    await expect(page.getByRole("heading", { name: "Accra Market Women" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Send join request" })).toBeVisible();
  });

  test("joining is blocked while the user owes money", async ({ page }) => {
    await poolsScreen(page, { platformOwed: 40 });
    await page.goto(`/pools?invite=${CODE}`);

    await expect(page.getByRole("heading", { name: "Accra Market Women" })).toBeVisible();
    await expect(page.getByText("You owe GHS 40.00. You can't join a pool until it's repaid.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Send join request" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "See what I owe" })).toHaveAttribute("href", "/pools#what-i-owe");
  });

  test("platform debt is repaid with the 12.5% premium", async ({ page }) => {
    const api = await poolsScreen(page, { platformOwed: 40 });
    let redeemed = false;
    api.post(/^\/redeemDebt\//, () => {
      redeemed = true;
      return ok({});
    });

    await page.goto("/pools#what-i-owe");
    const card = page.getByTestId("platform-debt");
    await expect(card.getByText("Owed to SousuBoxx")).toBeVisible();
    await expect(card.getByText("GHS 45.00", { exact: true })).toBeVisible(); // 40 + 12.5%

    page.once("dialog", (dialog) => void dialog.accept());
    await card.getByRole("button", { name: "Repay GHS 45.00" }).click();
    await expect(page.getByText("Debt repaid. Your pools are back to normal.")).toBeVisible();
    expect(redeemed).toBe(true);
  });

  test("not enough balance to repay offers a deposit that returns to the debt card", async ({ page }) => {
    const api = await poolsScreen(page, { platformOwed: 40, available: 10 });
    api.post(/^\/redeemDebt\//, fail(400, "INSUFFICIENT_FUNDS", "Not enough", { redemptionAmountDue: 45 }));

    await page.goto("/pools");
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Repay GHS 45.00" }).click();
    await expect(page.getByText("You need GHS 35.00 more in your balance to clear this debt.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Add funds" })).toHaveAttribute(
      "href",
      `/deposit?amount=35.00&returnTo=${encodeURIComponent("/pools#what-i-owe")}`
    );
  });

  test("a join request without enough balance offers a deposit that returns to the invite", async ({ page }) => {
    const api = await poolsScreen(page);
    api.post(/^\/groupPools\/requests\//, fail(400, "INSUFFICIENT_FUNDS", "Not enough"));

    await page.goto(`/pools?invite=${CODE}`);
    await page.getByLabel(/I understand that if I default/).check();
    await page.getByLabel("Yes, charge automatically").check();
    await page.getByRole("button", { name: "Send join request" }).click();

    await expect(page.getByRole("link", { name: "Add GHS 120.00 and come back" })).toHaveAttribute(
      "href",
      `/deposit?amount=120.00&returnTo=${encodeURIComponent(`/pools?invite=${CODE}`)}`
    );
  });
});
