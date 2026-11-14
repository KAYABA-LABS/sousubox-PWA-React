import { describe, expect, it } from "vitest";
import { timeLeft } from "@/components/group-pools/AcceptOrderBanner";

describe("timeLeft", () => {
  const now = Date.parse("2026-11-12T10:00:00Z");
  it("formats hours and minutes until the deadline", () => {
    expect(timeLeft("2026-11-13T07:30:00Z", now)).toBe("21h 30m left");
    expect(timeLeft("2026-11-12T10:05:00Z", now)).toBe("5m left");
  });
  it("is null once passed or without a deadline", () => {
    expect(timeLeft("2026-11-12T09:00:00Z", now)).toBeNull();
    expect(timeLeft(null, now)).toBeNull();
    expect(timeLeft("not a date", now)).toBeNull();
  });
});
