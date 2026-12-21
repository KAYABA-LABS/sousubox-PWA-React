import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, setAuthErrorHandler, setAuthTokenGetter } from "@/lib/api";

function mockFetch(status: number, body: unknown) {
  return vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  setAuthErrorHandler(null);
  setAuthTokenGetter(() => Promise.resolve(null));
});

describe("apiFetch auth handling", () => {
  it("sends the Bearer token on new endpoints too", async () => {
    setAuthTokenGetter(() => Promise.resolve("tok"));
    const fetchSpy = mockFetch(200, { success: true, data: { unreadCount: 2 } });
    await api.getUnreadNotificationCount();
    const init = fetchSpy.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
  });

  it("reports 401 UNAUTHENTICATED (read from `code`) and throws an ApiError", async () => {
    setAuthTokenGetter(() => Promise.resolve("tok"));
    const handler = vi.fn();
    setAuthErrorHandler(handler);
    mockFetch(401, { success: false, message: "Authentication required.", code: "UNAUTHENTICATED" });
    await expect(api.listSupportTickets("u1")).rejects.toMatchObject({ code: "UNAUTHENTICATED", status: 401 });
    expect(handler).toHaveBeenCalledWith({ code: "UNAUTHENTICATED", status: 401, hadToken: true });
  });

  it("reports 403 FORBIDDEN_USER_MISMATCH but not other 403s", async () => {
    const handler = vi.fn();
    setAuthErrorHandler(handler);
    mockFetch(403, { success: false, code: "FORBIDDEN_USER_MISMATCH" });
    await expect(api.getUserProfile("u1")).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledWith(expect.objectContaining({ code: "FORBIDDEN_USER_MISMATCH", hadToken: false }));

    handler.mockClear();
    mockFetch(403, { success: false, error: "NOT_A_MODERATOR" });
    await expect(api.getModeratorApplicationStatus("u1")).rejects.toMatchObject({ code: "NOT_A_MODERATOR" });
    expect(handler).not.toHaveBeenCalled();
  });
});
