import { describe, expect, it } from "vitest";
import { normalizeMember } from "@/lib/groupPoolMembers";
import { eligibilityRows } from "@/lib/moderatorEligibility";

describe("normalizeMember", () => {
  it("reads a nested user", () => {
    expect(
      normalizeMember({ role: "MODERATOR", joinedAt: "2026-10-01", user: { id: "u1", username: "ama", firstName: "Ama", lastName: "K", photoUrl: null } })
    ).toEqual({
      userId: "u1",
      role: "MODERATOR",
      joinedAt: "2026-10-01",
      user: { id: "u1", username: "ama", firstName: "Ama", lastName: "K", photoUrl: null },
    });
  });

  it("reads a flat record with userId and memberRole", () => {
    const member = normalizeMember({ userId: "u2", username: "kofi", memberRole: "MEMBER" });
    expect(member).toMatchObject({ userId: "u2", role: "MEMBER", user: { id: "u2", username: "kofi" } });
  });

  it("drops records without an id", () => {
    expect(normalizeMember({ username: "ghost" })).toBeNull();
  });
});

describe("eligibilityRows", () => {
  const snapshot = {
    kycStatus: "VERIFIED",
    amountOwedBalance: 0,
    groupDebtOutstanding: 0,
    reputationScore: 640,
    accountAgeDays: 12,
    completedPools: 1,
    stats: { contributionScore: 300, reliabilityScore: 55, trustScore: 400, completionScore: 200, totalActiveDays: 9 },
    required: {
      minReputation: 700,
      minAccountAgeDays: 30,
      minCompletedPools: 2,
      moderatorMinContributionScore: 500,
      moderatorMinReliabilityScore: 60,
      moderatorMinTrustScore: 300,
      moderatorMinCompletionScore: 250,
      moderatorMinTotalActiveDays: 20,
    },
  };

  it("pairs each gate with the user's value and the requirement", () => {
    const rows = eligibilityRows(
      [
        { code: "REPUTATION_TOO_LOW", message: "low" },
        { code: "CONTRIBUTION_SCORE_TOO_LOW", message: "low" },
        { code: "NOT_ENOUGH_ACTIVE_DAYS", message: "few" },
        { code: "NOT_ENOUGH_COMPLETED_POOLS", message: "few" },
      ],
      snapshot
    );
    const byCode = Object.fromEntries(rows.map((r) => [r.code, r]));
    expect(byCode.REPUTATION_TOO_LOW).toMatchObject({ met: false, value: "640", required: "700" });
    expect(byCode.CONTRIBUTION_SCORE_TOO_LOW).toMatchObject({ met: false, value: "300", required: "500" });
    expect(byCode.NOT_ENOUGH_ACTIVE_DAYS).toMatchObject({ met: false, value: "9 days", required: "20 days" });
    expect(byCode.TRUST_SCORE_TOO_LOW).toMatchObject({ met: true, value: "400", required: "300" });
    expect(byCode.NOT_ENOUGH_COMPLETED_POOLS.message).toMatch(/without ever defaulting/);
    expect(byCode.KYC_REQUIRED.required).toBeNull();
  });

  it("still lists unknown failure codes", () => {
    const rows = eligibilityRows([{ code: "SOMETHING_NEW", message: "New rule not met" }], null);
    expect(rows.at(-1)).toMatchObject({ code: "SOMETHING_NEW", label: "New rule not met", met: false });
    expect(rows.every((r) => r.code === "SOMETHING_NEW" || r.value === null)).toBe(true);
  });
});
