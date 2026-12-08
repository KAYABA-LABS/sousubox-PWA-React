import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ApiError, setApiUserIdGetter, setAuthTokenGetter } from "@/lib/api";
import { getReferralHistory } from "@/services/profileService";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  setApiUserIdGetter(() => null);
  setAuthTokenGetter(() => Promise.resolve(null));
});

test("profile service returns paginated referral history", async () => {
  const history = { referrals: [], total: 24, page: 2, limit: 10 };
  globalThis.fetch = (() => Promise.resolve(Response.json({ success: true, data: history }))) as typeof fetch;

  assert.deepEqual(await getReferralHistory("user-1", 2, 10), history);
});

test("profile service surfaces referral history backend and incomplete-response errors", async () => {
  globalThis.fetch = (() => Promise.resolve(Response.json({ success: false, error: "HISTORY_UNAVAILABLE", message: "Unavailable" }))) as typeof fetch;
  await assert.rejects(getReferralHistory("user-1"), (error: unknown) =>
    error instanceof ApiError && error.code === "HISTORY_UNAVAILABLE" && error.message === "Unavailable",
  );

  globalThis.fetch = (() => Promise.resolve(Response.json({ success: true }))) as typeof fetch;
  await assert.rejects(getReferralHistory("user-1"), (error: unknown) =>
    error instanceof ApiError && error.code === "INCOMPLETE_REFERRAL_HISTORY_RESPONSE",
  );
});
