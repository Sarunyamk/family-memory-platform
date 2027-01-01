import { describe, expect, it } from "vitest";
import {
  buildPrivacyRequestOpenKey,
  calculatePrivacyRequestSlaTarget,
  toPrivacyRequestView,
  type PrivacyRequestView,
} from "./privacy-requests";

type PrivacyRequestRow = Parameters<typeof toPrivacyRequestView>[0];

const NOW = new Date("2027-01-01T00:00:00.000Z");

function sampleRow(overrides: Partial<PrivacyRequestRow> = {}): PrivacyRequestRow {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    type: "access_export",
    requesterKind: "user",
    requesterUserId: "22222222-2222-4222-8222-222222222222",
    subjectMemberId: null,
    familyId: null,
    submittedByUserId: "22222222-2222-4222-8222-222222222222",
    channel: "in_app_user",
    targetRefs: [{ resourceType: "memory", resourceId: "m-1" }],
    summary: "ขอข้อมูล",
    state: "received",
    assignedRole: "super_admin",
    slaTargetAt: new Date(NOW.getTime() + 168 * 60 * 60 * 1000),
    slaPausedAt: null,
    slaPauseUsed: false,
    firstResponseAt: null,
    resolvedAt: null,
    outcomeCode: null,
    outcomeSummary: null,
    openKey: "open-key",
    requestRevision: 1,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  } as PrivacyRequestRow;
}

describe("privacy request helpers", () => {
  it("builds an order-insensitive open key scoped by requester, type, and targets", () => {
    const first = buildPrivacyRequestOpenKey({
      requesterUserId: "user-1",
      type: "deletion",
      targetRefs: [
        { resourceType: "memory", resourceId: "m1" },
        { resourceType: "board", resourceId: "b1" },
      ],
    });
    const reordered = buildPrivacyRequestOpenKey({
      requesterUserId: "user-1",
      type: "deletion",
      targetRefs: [
        { resourceType: "board", resourceId: "b1" },
        { resourceType: "memory", resourceId: "m1" },
      ],
    });
    const differentType = buildPrivacyRequestOpenKey({
      requesterUserId: "user-1",
      type: "hide",
      targetRefs: [{ resourceType: "memory", resourceId: "m1" }],
    });
    expect(first).toBe(reordered);
    expect(first).toBe("user:user-1:deletion:board:b1|memory:m1");
    expect(differentType).not.toBe(first);
    expect(
      buildPrivacyRequestOpenKey({ requesterUserId: "user-1", type: "other", targetRefs: [] }),
    ).toBe("user:user-1:other:-");
  });

  it("calculates the 7 calendar day (168 hour) SLA target", () => {
    expect(calculatePrivacyRequestSlaTarget(NOW).toISOString()).toBe("2027-01-08T00:00:00.000Z");
  });

  it("projects a requester-safe view without staff assignment or internal pause fields", () => {
    const view = toPrivacyRequestView(sampleRow()) as PrivacyRequestView & Record<string, unknown>;
    expect(view).toMatchObject({
      requestId: "11111111-1111-4111-8111-111111111111",
      type: "access_export",
      state: "received",
      requestRevision: 1,
      targetRefs: [{ resourceType: "memory", resourceId: "m-1" }],
      createdAt: NOW.toISOString(),
      slaTargetAt: new Date(NOW.getTime() + 168 * 60 * 60 * 1000).toISOString(),
    });
    expect(view).not.toHaveProperty("assignedRole");
    expect(view).not.toHaveProperty("openKey");
    expect(view).not.toHaveProperty("slaPausedAt");
    expect(view).not.toHaveProperty("slaPauseUsed");
  });

  it("keeps an empty view target list when stored JSON is malformed", () => {
    const view = toPrivacyRequestView(sampleRow({ targetRefs: { bad: true } }));
    expect(view.targetRefs).toEqual([]);
  });
});
