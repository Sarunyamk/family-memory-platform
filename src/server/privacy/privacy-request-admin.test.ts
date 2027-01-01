import { describe, expect, it } from "vitest";
import { calculateResumedSlaTarget, toPrivacyRequestStaffView } from "./privacy-request-admin";

type PrivacyRequestRow = Parameters<typeof toPrivacyRequestStaffView>[0];

const NOW = new Date("2027-01-01T00:00:00.000Z");

function sampleRow(overrides: Partial<PrivacyRequestRow> = {}): PrivacyRequestRow {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    type: "correction",
    requesterKind: "contact",
    requesterUserId: null,
    subjectMemberId: null,
    familyId: null,
    submittedByUserId: "22222222-2222-4222-8222-222222222222",
    channel: "email",
    targetRefs: [{ resourceType: "member", resourceId: "m-1" }],
    summary: "ขอแก้ไขชื่อ",
    state: "triage",
    assignedRole: "platform_super_admin",
    slaTargetAt: new Date(NOW.getTime() + 168 * 60 * 60 * 1000),
    slaPausedAt: null,
    slaPauseUsed: false,
    firstResponseAt: NOW,
    resolvedAt: null,
    outcomeCode: null,
    outcomeSummary: null,
    openKey: "member:member-1:correction:member:m-1",
    requestRevision: 2,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  } as PrivacyRequestRow;
}

describe("admin privacy request helpers", () => {
  it("projects a staff view with assignment but without internal keys or pause fields", () => {
    const view = toPrivacyRequestStaffView(sampleRow()) as ReturnType<
      typeof toPrivacyRequestStaffView
    > &
      Record<string, unknown>;
    expect(view).toMatchObject({
      requestId: "11111111-1111-4111-8111-111111111111",
      state: "triage",
      assignedRole: "platform_super_admin",
      requestRevision: 2,
    });
    expect(view).not.toHaveProperty("openKey");
    expect(view).not.toHaveProperty("slaPausedAt");
    expect(view).not.toHaveProperty("slaPauseUsed");
  });

  it("shifts the SLA target by the exact pause duration and never earlier", () => {
    const target = new Date("2027-01-08T00:00:00.000Z");
    const pausedAt = new Date("2027-01-02T00:00:00.000Z");
    const resumedAt = new Date("2027-01-02T05:30:00.000Z");
    expect(calculateResumedSlaTarget(target, pausedAt, resumedAt)?.toISOString()).toBe(
      "2027-01-08T05:30:00.000Z",
    );
    expect(
      calculateResumedSlaTarget(
        target,
        pausedAt,
        new Date("2027-01-01T23:00:00.000Z"),
      )?.toISOString(),
    ).toBe(target.toISOString());
    expect(calculateResumedSlaTarget(null, pausedAt, resumedAt)).toBeNull();
  });
});
