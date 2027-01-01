import { describe, expect, it } from "vitest";
import {
  awaitRequesterPrivacyRequestInputSchema,
  createAdminPrivacyRequestInputSchema,
  createFamilyPrivacyRequestInputSchema,
  createMyPrivacyRequestInputSchema,
  listAdminPrivacyRequestsQuerySchema,
  rejectPrivacyRequestInputSchema,
  resolvePrivacyRequestInputSchema,
  triagePrivacyRequestInputSchema,
  withdrawMyPrivacyRequestInputSchema,
} from "./privacy";

describe("privacy request schemas", () => {
  it("accepts valid create inputs and normalizes trims", () => {
    expect(createMyPrivacyRequestInputSchema.parse({ type: "access_export" })).toEqual({
      type: "access_export",
    });
    expect(
      createMyPrivacyRequestInputSchema.parse({
        type: "deletion",
        targetRefs: [{ resourceType: " memory ", resourceId: " mem_123 " }],
        summary: "  ขอตรวจสอบข้อมูล  ",
      }),
    ).toEqual({
      type: "deletion",
      targetRefs: [{ resourceType: "memory", resourceId: "mem_123" }],
      summary: "ขอตรวจสอบข้อมูล",
    });
  });

  it("rejects invalid types, target refs, limits, and unknown fields", () => {
    expect(() => createMyPrivacyRequestInputSchema.parse({ type: "unknown" })).toThrow();
    expect(() =>
      createMyPrivacyRequestInputSchema.parse({
        type: "other",
        targetRefs: [{ resourceType: "Bad Type", resourceId: "x" }],
      }),
    ).toThrow();
    expect(() =>
      createMyPrivacyRequestInputSchema.parse({
        type: "other",
        targetRefs: [{ resourceType: "memory", resourceId: "bad/id" }],
      }),
    ).toThrow();
    expect(() =>
      createMyPrivacyRequestInputSchema.parse({
        type: "other",
        targetRefs: Array.from({ length: 21 }, (_, index) => ({
          resourceType: "memory",
          resourceId: `m-${index}`,
        })),
      }),
    ).toThrow();
    expect(() =>
      createMyPrivacyRequestInputSchema.parse({
        type: "other",
        summary: "x".repeat(1001),
      }),
    ).toThrow();
    expect(() =>
      createMyPrivacyRequestInputSchema.parse({ type: "other", unexpected: true }),
    ).toThrow();
  });

  it("validates withdraw inputs with positive expectedRequestRevision", () => {
    expect(withdrawMyPrivacyRequestInputSchema.parse({ expectedRequestRevision: 1 })).toEqual({
      expectedRequestRevision: 1,
    });
    expect(() =>
      withdrawMyPrivacyRequestInputSchema.parse({ expectedRequestRevision: 0 }),
    ).toThrow();
    expect(() =>
      withdrawMyPrivacyRequestInputSchema.parse({ expectedRequestRevision: 1.5 }),
    ).toThrow();
    expect(() =>
      withdrawMyPrivacyRequestInputSchema.parse({ expectedRequestRevision: 1, extra: true }),
    ).toThrow();
    expect(() => withdrawMyPrivacyRequestInputSchema.parse({})).toThrow();
  });

  it("validates admin intake inputs restricted to email/contact channels", () => {
    expect(
      createAdminPrivacyRequestInputSchema.parse({
        type: "correction",
        channel: "email",
        subjectMemberId: "11111111-1111-4111-8111-111111111111",
        targetRefs: [{ resourceType: "member", resourceId: "m-1" }],
        summary: "  ขอแก้ไขชื่อ  ",
      }),
    ).toEqual({
      type: "correction",
      channel: "email",
      subjectMemberId: "11111111-1111-4111-8111-111111111111",
      targetRefs: [{ resourceType: "member", resourceId: "m-1" }],
      summary: "ขอแก้ไขชื่อ",
    });
    expect(
      createAdminPrivacyRequestInputSchema.parse({ type: "other", channel: "contact" }),
    ).toEqual({ type: "other", channel: "contact" });
    expect(() =>
      createAdminPrivacyRequestInputSchema.parse({ type: "other", channel: "in_app_user" }),
    ).toThrow();
    expect(() =>
      createAdminPrivacyRequestInputSchema.parse({
        type: "other",
        channel: "email",
        subjectMemberId: "not-a-uuid",
      }),
    ).toThrow();
    expect(() =>
      createAdminPrivacyRequestInputSchema.parse({
        type: "other",
        channel: "email",
        requesterUserId: "11111111-1111-4111-8111-111111111111",
      }),
    ).toThrow();
  });

  it("validates family intake inputs requiring a member id without channel spoofing", () => {
    expect(
      createFamilyPrivacyRequestInputSchema.parse({
        memberId: "11111111-1111-4111-8111-111111111111",
        type: "hide",
        targetRefs: [{ resourceType: "media", resourceId: "media-1" }],
        summary: "  ขอซ่อนรูป  ",
      }),
    ).toEqual({
      memberId: "11111111-1111-4111-8111-111111111111",
      type: "hide",
      targetRefs: [{ resourceType: "media", resourceId: "media-1" }],
      summary: "ขอซ่อนรูป",
    });
    expect(() => createFamilyPrivacyRequestInputSchema.parse({ type: "other" })).toThrow();
    expect(() =>
      createFamilyPrivacyRequestInputSchema.parse({
        memberId: "not-a-uuid",
        type: "other",
      }),
    ).toThrow();
    expect(() =>
      createFamilyPrivacyRequestInputSchema.parse({
        memberId: "11111111-1111-4111-8111-111111111111",
        type: "other",
        channel: "in_app_family",
      }),
    ).toThrow();
    expect(() =>
      createFamilyPrivacyRequestInputSchema.parse({
        memberId: "11111111-1111-4111-8111-111111111111",
        type: "other",
        requesterKind: "member_without_user",
      }),
    ).toThrow();
  });

  it("validates admin transition inputs and outcome requirements", () => {
    expect(triagePrivacyRequestInputSchema.parse({ expectedRequestRevision: 1 })).toEqual({
      expectedRequestRevision: 1,
    });
    expect(
      awaitRequesterPrivacyRequestInputSchema.parse({
        expectedRequestRevision: 2,
        reason: "  รอผู้ขอยืนยันตัวตน  ",
      }),
    ).toEqual({ expectedRequestRevision: 2, reason: "รอผู้ขอยืนยันตัวตน" });
    expect(() =>
      awaitRequesterPrivacyRequestInputSchema.parse({ expectedRequestRevision: 2, reason: "  " }),
    ).toThrow();
    expect(
      resolvePrivacyRequestInputSchema.parse({
        expectedRequestRevision: 4,
        outcomeCode: "export_ready",
        outcomeSummary: "  พร้อมดาวน์โหลด  ",
      }),
    ).toEqual({
      expectedRequestRevision: 4,
      outcomeCode: "export_ready",
      outcomeSummary: "พร้อมดาวน์โหลด",
    });
    expect(() => resolvePrivacyRequestInputSchema.parse({ expectedRequestRevision: 4 })).toThrow();
    expect(() =>
      resolvePrivacyRequestInputSchema.parse({
        expectedRequestRevision: 4,
        outcomeCode: "x".repeat(65),
      }),
    ).toThrow();
    expect(
      rejectPrivacyRequestInputSchema.parse({
        expectedRequestRevision: 3,
        outcomeSummary: "นอกขอบเขตที่ให้บริการ",
        reason: "duplicate_out_of_scope",
      }),
    ).toEqual({
      expectedRequestRevision: 3,
      outcomeSummary: "นอกขอบเขตที่ให้บริการ",
      reason: "duplicate_out_of_scope",
    });
    expect(
      rejectPrivacyRequestInputSchema.parse({
        expectedRequestRevision: 3,
        outcomeCode: "not_eligible",
      }),
    ).toEqual({ expectedRequestRevision: 3, outcomeCode: "not_eligible" });
    expect(() => rejectPrivacyRequestInputSchema.parse({ expectedRequestRevision: 3 })).toThrow();
    expect(() =>
      rejectPrivacyRequestInputSchema.parse({
        expectedRequestRevision: 3,
        outcomeCode: "not_eligible",
        extra: true,
      }),
    ).toThrow();
  });

  it("validates admin list filters, pagination bounds, and rejects unknown query keys", () => {
    expect(
      listAdminPrivacyRequestsQuerySchema.parse({
        state: "received",
        type: "deletion",
        requesterKind: "contact",
        limit: "20",
      }),
    ).toEqual({
      state: "received",
      type: "deletion",
      requesterKind: "contact",
      limit: 20,
    });
    expect(() => listAdminPrivacyRequestsQuerySchema.parse({ state: "closed" })).toThrow();
    expect(() => listAdminPrivacyRequestsQuerySchema.parse({ limit: "101" })).toThrow();
    expect(() => listAdminPrivacyRequestsQuerySchema.parse({ limit: "0" })).toThrow();
    expect(() => listAdminPrivacyRequestsQuerySchema.parse({ unknown: "1" })).toThrow();
    expect(() => listAdminPrivacyRequestsQuerySchema.parse({ familyId: "not-a-uuid" })).toThrow();
  });
});
