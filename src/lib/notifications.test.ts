import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ApiError, setAuthTokenGetter } from "@/lib/api";
import { notificationsApi } from "@/lib/notifications";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  setAuthTokenGetter(() => Promise.resolve(null));
});

test("notification list sends filters, cursor, and session bearer token", async () => {
  const requested: Array<{ url: string; authorization: string | null }> = [];
  setAuthTokenGetter(() => Promise.resolve("session-token"));
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    requested.push({
      url: String(input),
      authorization: new Headers(init?.headers).get("Authorization"),
    });
    return Promise.resolve(Response.json({ success: true, data: { items: [], pageInfo: {} } }));
  }) as typeof fetch;

  await notificationsApi.getNotifications({
    limit: 20,
    cursor: "cursor /?&",
    status: "unread",
    category: "ACCOUNT",
  });

  assert.equal(requested.length, 1);
  const url = new URL(requested[0].url, "http://localhost");
  assert.equal(url.pathname, "/api/backend/notifications");
  assert.equal(url.searchParams.get("limit"), "20");
  assert.equal(url.searchParams.get("cursor"), "cursor /?&");
  assert.equal(url.searchParams.get("status"), "unread");
  assert.equal(url.searchParams.get("category"), "ACCOUNT");
  assert.equal(requested[0].authorization, "Bearer session-token");
});

test("mark read encodes notification IDs and uses PATCH", async () => {
  let request: { url: string; method: string | undefined } | undefined;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    request = { url: String(input), method: init?.method };
    return Promise.resolve(Response.json({ success: true, data: {} }));
  }) as typeof fetch;

  await notificationsApi.markRead("notification /?id");

  assert.equal(request?.url, "/api/backend/notifications/notification%20%2F%3Fid/read");
  assert.equal(request?.method, "PATCH");
});

test("mark all read sends an optional cutoff as the PATCH body", async () => {
  let request: { method: string | undefined; body: string | undefined } | undefined;
  globalThis.fetch = ((_: RequestInfo | URL, init?: RequestInit) => {
    request = { method: init?.method, body: init?.body?.toString() };
    return Promise.resolve(Response.json({ success: true, data: { updated: 2 } }));
  }) as typeof fetch;

  await notificationsApi.markAllRead("2026-11-24T00:00:00.000Z");

  assert.equal(request?.method, "PATCH");
  assert.deepEqual(JSON.parse(request?.body ?? "{}"), { before: "2026-11-24T00:00:00.000Z" });
});

test("API errors preserve backend validation details", async () => {
  globalThis.fetch = (() => Promise.resolve(Response.json(
    { message: "Invalid request", errors: [{ field: "cursor", message: "Invalid cursor" }] },
    { status: 400 },
  ))) as typeof fetch;

  await assert.rejects(
    notificationsApi.getNotifications(),
    (error: unknown) => error instanceof ApiError && error.message.includes("cursor"),
  );
});

test("load more requests carry the supplied opaque cursor", async () => {
  let requestUrl = "";
  globalThis.fetch = ((input: RequestInfo | URL) => {
    requestUrl = String(input);
    return Promise.resolve(Response.json({ success: true, data: { items: [], pageInfo: {} } }));
  }) as typeof fetch;

  await notificationsApi.getNotifications({ limit: 20, cursor: "opaque cursor", status: "all" });

  assert.equal(new URL(requestUrl, "http://localhost").searchParams.get("cursor"), "opaque cursor");
});

test("unread count uses the dedicated user-scoped endpoint", async () => {
  let requestUrl = "";
  globalThis.fetch = ((input: RequestInfo | URL) => {
    requestUrl = String(input);
    return Promise.resolve(Response.json({ success: true, data: { unreadCount: 4 } }));
  }) as typeof fetch;

  const response = await notificationsApi.getUnreadCount();

  assert.equal(requestUrl, "/api/backend/notifications/unread-count");
  assert.equal(response.data.unreadCount, 4);
});
