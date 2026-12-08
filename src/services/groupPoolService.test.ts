import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ApiError, setApiUserIdGetter, setAuthTokenGetter } from "@/lib/api";
import { groupPoolService } from "@/services/groupPoolService";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  setApiUserIdGetter(() => null);
  setAuthTokenGetter(() => Promise.resolve(null));
});

test("group-pool service requires data for reads but accepts message-only mutation success", async () => {
  globalThis.fetch = (() => Promise.resolve(Response.json({ success: true }))) as typeof fetch;

  await assert.rejects(
    groupPoolService.getMyGroupPoolDebts("user-1"),
    (error: unknown) => error instanceof ApiError && error.code === "INCOMPLETE_GROUP_POOL_RESPONSE",
  );

  globalThis.fetch = (() => Promise.resolve(Response.json({ success: true, message: "Join request cancelled" }))) as typeof fetch;
  await assert.doesNotReject(groupPoolService.cancelGroupPoolJoinRequest("user-1", "request-1"));
});

test("group-pool service preserves backend errors even in successful HTTP responses", async () => {
  globalThis.fetch = (() => Promise.resolve(Response.json({
    success: false,
    error: "NOT_A_MEMBER",
    message: "Not a member",
  }))) as typeof fetch;

  await assert.rejects(
    groupPoolService.getGroupPoolTransparency("user-1", "pool-1"),
    (error: unknown) => error instanceof ApiError && error.code === "NOT_A_MEMBER" && error.message === "Not a member",
  );
});

test("group-pool service allows successful no-data mutation responses", async () => {
  globalThis.fetch = (() => Promise.resolve(Response.json({ success: true, message: "Join request cancelled" }))) as typeof fetch;

  await assert.doesNotReject(groupPoolService.cancelGroupPoolJoinRequest("user-1", "request-1"));
});

test("moderator overview service rejects incomplete read envelopes", async () => {
  globalThis.fetch = (() => Promise.resolve(Response.json({ success: true }))) as typeof fetch;

  for (const read of [
    () => groupPoolService.getModeratorApplicationStatus("user-1"),
    () => groupPoolService.getModeratedGroupPools("user-1"),
    () => groupPoolService.getModeratorEarnings("user-1"),
  ]) {
    await assert.rejects(
      read(),
      (error: unknown) => error instanceof ApiError && error.code === "INCOMPLETE_GROUP_POOL_RESPONSE",
    );
  }
});
