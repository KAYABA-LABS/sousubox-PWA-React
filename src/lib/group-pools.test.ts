import assert from "node:assert/strict";
import { afterEach, test } from "vitest";
import { ApiError, api, setApiUserIdGetter, setAuthTokenGetter } from "@/lib/api";

const originalFetch = globalThis.fetch;
const captured: Array<{ url: string; method: string | undefined; body: string | undefined; authorization: string | null }> = [];

function mockResponse(data: unknown = {}) {
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    captured.push({
      url: String(input),
      method: init?.method,
      body: init?.body?.toString(),
      authorization: new Headers(init?.headers).get("Authorization"),
    });
    return Promise.resolve(Response.json(data));
  }) as typeof fetch;
}
function route(url: string) {
  const parsed = new URL(url, "http://localhost");
  return `${parsed.pathname}${parsed.search}`;
}

afterEach(() => {
  captured.length = 0;
  globalThis.fetch = originalFetch;
  setApiUserIdGetter(() => null);
  setAuthTokenGetter(() => Promise.resolve(null));
});

test("invite preview encodes invite code and uses the resolved user identity", async () => {
  setApiUserIdGetter(() => "db-user /1");
  mockResponse({ success: true, data: { id: "pool-1", status: "FORMING" } });

  await api.previewGroupPool("clerk-user", "AB C/?");

  assert.equal(route(captured[0].url), "/api/backend/groupPools/preview/db-user%20%2F1?code=AB+C%2F%3F");
});
test("join request posts all required backend consents and optional manual order acceptance", async () => {
  mockResponse({ success: true, data: { id: "request-1", status: "PENDING" } });

  await api.requestToJoinGroupPool("user-1", {
    code: "ABCD2345",
    debtVisibilityConsent: true,
    autoChargeConsent: false,
    acceptPayoutOrder: true,
    note: "Ready to join",
  });

  assert.equal(route(captured[0].url), "/api/backend/groupPools/requests/user-1");
  assert.equal(captured[0].method, "POST");
  assert.deepEqual(JSON.parse(captured[0].body ?? "{}"), {
    code: "ABCD2345",
    debtVisibilityConsent: true,
    autoChargeConsent: false,
    acceptPayoutOrder: true,
    note: "Ready to join",
  });
});

test("join request history, cancellation, and completion use exact backend routes", async () => {
  mockResponse({ success: true, data: [] });
  await api.getMyGroupPoolJoinRequests("user /1");
  await api.cancelGroupPoolJoinRequest("user /1", "request/?1");
  await api.completeGroupPoolJoin("user /1", "request/?1");

  assert.deepEqual(captured.map(({ url, method }) => [route(url), method]), [
    ["/api/backend/groupPools/myRequests/user%20%2F1", undefined],
    ["/api/backend/groupPools/requests/request%2F%3F1/cancel/user%20%2F1", "POST"],
    ["/api/backend/groupPools/requests/request%2F%3F1/completeJoin/user%20%2F1", "POST"],
  ]);
});

test("member debt, repayment, payout-order acceptance, and reserve relock use backend routes and payloads", async () => {
  mockResponse({ success: true, data: { totalOutstanding: 0, debts: [] } });
  await api.getMyGroupPoolDebts("user-1");
  await api.repayMyGroupPoolDebt("user-1", "pool/1");
  await api.acceptGroupPoolPayoutOrder("user-1", "pool/1");
  await api.relockGroupPoolReserve("user-1", "pool/1", 45.5);

  assert.deepEqual(captured.map(({ url, method, body }) => [route(url), method, body]), [
    ["/api/backend/groupPools/myDebts/user-1", undefined, undefined],
    ["/api/backend/groupPools/debts/repay/user-1", "POST", JSON.stringify({ poolId: "pool/1" })],
    ["/api/backend/groupPools/pool%2F1/order/accept/user-1", "POST", undefined],
    ["/api/backend/groupPools/pool%2F1/reserve/relock/user-1", "POST", JSON.stringify({ amount: 45.5 })],
  ]);
});

test("debt repayment omits poolId when repaying across pools", async () => {
  mockResponse({ success: true, data: { repaid: 25, remainingOutstanding: 0 } });
  await api.repayMyGroupPoolDebt("user-1");

  assert.equal(captured[0].body, "{}");
});

test("transparency and swap responses use member-scoped endpoints", async () => {
  mockResponse({ success: true, data: [] });
  await api.getGroupPoolTransparency("user-1", "pool/?1");
  await api.getGroupPoolSwaps("user-1", "pool/?1");
  await api.proposeGroupPoolSwap("user-1", "pool/?1", 2, 5);
  await api.acceptGroupPoolSwap("user-1", "swap/1");
  await api.declineGroupPoolSwap("user-1", "swap/1");
  await api.cancelGroupPoolSwap("user-1", "swap/1");
  assert.deepEqual(captured.map(({ url, method, body }) => [route(url), method, body]), [
    ["/api/backend/groupPools/pool%2F%3F1/transparency/user-1", undefined, undefined],
    ["/api/backend/groupPools/pool%2F%3F1/swaps/user-1", undefined, undefined],
    ["/api/backend/groupPools/pool%2F%3F1/swaps/propose/user-1", "POST", JSON.stringify({ cycleA: 2, cycleB: 5 })],
    ["/api/backend/groupPools/swaps/swap%2F1/accept/user-1", "POST", undefined],
    ["/api/backend/groupPools/swaps/swap%2F1/decline/user-1", "POST", undefined],
    ["/api/backend/groupPools/swaps/swap%2F1/cancel/user-1", "POST", undefined],
  ]);
});

test("member group-pool client forwards bearer auth and propagates backend errors", async () => {
  setAuthTokenGetter(() => Promise.resolve("session-token"));
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    captured.push({
      url: String(input),
      method: init?.method,
      body: init?.body?.toString(),
      authorization: new Headers(init?.headers).get("Authorization"),
    });
    return Promise.resolve(Response.json({ success: false, message: "Not a member", error: "NOT_A_MEMBER" }, { status: 404 }));
  }) as typeof fetch;

  await assert.rejects(
    api.getGroupPoolTransparency("user-1", "pool-1"),
    (error: unknown) => error instanceof ApiError && error.code === "NOT_A_MEMBER" && error.message === "Not a member",
  );
  assert.equal(captured[0].authorization, "Bearer session-token");
});

test("moderator overview reads use resolved identity and bearer auth", async () => {
  setApiUserIdGetter(() => "db-user /1");
  setAuthTokenGetter(() => Promise.resolve("session-token"));
  mockResponse({ success: true, data: {} });

  await api.getModeratorApplicationStatus("clerk-user");
  await api.getModeratedGroupPools("clerk-user");
  await api.getModeratorEarnings("clerk-user");

  assert.deepEqual(captured.map(({ url, method }) => [route(url), method]), [
    ["/api/backend/moderator/status/db-user%20%2F1", undefined],
    ["/api/backend/groupPools/moderated/db-user%20%2F1", undefined],
    ["/api/backend/groupPools/earnings/db-user%20%2F1", undefined],
  ]);
  assert.deepEqual(captured.map(({ authorization }) => authorization), [
    "Bearer session-token",
    "Bearer session-token",
    "Bearer session-token",
  ]);
});

test("referral history sends resolved identity and pagination parameters", async () => {
  setApiUserIdGetter(() => "db-user /1");
  mockResponse({
    success: true,
    data: {
      referrals: [{ username: "friend", photoUrl: null, joinedAt: "2026-01-02T00:00:00.000Z", kycVerified: true, events: [{ eventType: "SIGNUP", points: 5, createdAt: "2026-01-02T00:00:00.000Z" }], pointsEarned: 5 }],
      total: 21,
      page: 2,
      limit: 10,
    },
  });

  const result = await api.getReferralHistory("clerk-user", 2, 10);

  assert.equal(route(captured[0].url), "/api/backend/users/db-user%20%2F1/referrals?page=2&limit=10");
  assert.equal(result.data?.referrals[0]?.events[0]?.eventType, "SIGNUP");
  assert.equal(result.data?.total, 21);
  assert.equal(result.data?.page, 2);
  assert.equal(result.data?.limit, 10);
});
