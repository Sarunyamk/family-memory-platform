import { describe, expect, it } from "vitest";
import { createMyPrivacyRequestInputSchema, withdrawMyPrivacyRequestInputSchema } from "./privacy";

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
});
