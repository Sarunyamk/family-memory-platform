import { describe, expect, it } from "vitest";
import {
  approveQuotaRequestInputSchema,
  approveStorageRequestInputSchema,
  cancelQuotaRequestInputSchema,
  cancelStorageRequestInputSchema,
  createQuotaRequestInputSchema,
  createStorageRequestInputSchema,
  directAdjustQuotaInputSchema,
  getFamilyQuotasQuerySchema,
  listQuotaRequestsQuerySchema,
  listStorageRequestsQuerySchema,
  rejectQuotaRequestInputSchema,
  rejectStorageRequestInputSchema,
  setStorageCapInputSchema,
} from "./quota";

const UUID = "11111111-1111-4111-8111-111111111111";

describe("quota domain schemas", () => {
  it("validates quota request create and decision inputs", () => {
    expect(
      createQuotaRequestInputSchema.safeParse({
        feature: "boards",
        requestedCeiling: 10,
        reason: "  ต้องการทำบอร์ดเพิ่ม ",
      }).success,
    ).toBe(true);
    expect(
      createQuotaRequestInputSchema.safeParse({ feature: "boards", requestedCeiling: -1 }).success,
    ).toBe(false);
    expect(
      createQuotaRequestInputSchema.safeParse({
        feature: "boards",
        requestedCeiling: 1.5,
      }).success,
    ).toBe(false);
    expect(
      createQuotaRequestInputSchema.safeParse({
        feature: "unknown",
        requestedCeiling: 10,
      }).success,
    ).toBe(false);
    expect(
      createQuotaRequestInputSchema.safeParse({
        feature: "boards",
        requestedCeiling: 10,
        extra: true,
      }).success,
    ).toBe(false);
    expect(cancelQuotaRequestInputSchema.safeParse({}).success).toBe(true);
    expect(cancelQuotaRequestInputSchema.safeParse({ expectedRequestRevision: 1 }).success).toBe(
      true,
    );
    expect(cancelQuotaRequestInputSchema.safeParse({ expectedRequestRevision: 0 }).success).toBe(
      false,
    );
    expect(
      approveQuotaRequestInputSchema.safeParse({
        grantedCeiling: 8,
        expectedRequestRevision: 1,
      }).success,
    ).toBe(true);
    expect(
      approveQuotaRequestInputSchema.safeParse({
        grantedCeiling: 8,
        expectedRequestRevision: 1,
        extra: 1,
      }).success,
    ).toBe(false);
    expect(
      rejectQuotaRequestInputSchema.safeParse({
        expectedRequestRevision: 1,
        reason: "not enough",
      }).success,
    ).toBe(true);
    expect(rejectQuotaRequestInputSchema.safeParse({}).success).toBe(false);
  });

  it("validates list filters, direct adjust, quota view query, and storage cap", () => {
    expect(
      listQuotaRequestsQuerySchema.safeParse({
        status: "pending",
        feature: "capsules",
        userId: UUID,
        limit: "20",
      }).success,
    ).toBe(true);
    expect(listQuotaRequestsQuerySchema.safeParse({ status: "open" }).success).toBe(false);
    expect(listQuotaRequestsQuerySchema.safeParse({ userId: "bad" }).success).toBe(false);
    expect(listQuotaRequestsQuerySchema.safeParse({ unknown: "1" }).success).toBe(false);
    expect(
      directAdjustQuotaInputSchema.safeParse({ ceiling: 0, expectedRevision: 1 }).success,
    ).toBe(true);
    expect(
      directAdjustQuotaInputSchema.safeParse({ ceiling: -1, expectedRevision: 1 }).success,
    ).toBe(false);
    expect(getFamilyQuotasQuerySchema.safeParse({ userId: UUID }).success).toBe(true);
    expect(getFamilyQuotasQuerySchema.safeParse({ userId: "bad" }).success).toBe(false);
    expect(getFamilyQuotasQuerySchema.safeParse({}).success).toBe(true);
    expect(
      setStorageCapInputSchema.safeParse({
        storageCapBytes: 5_000_000,
        expectedRevision: 1,
      }).success,
    ).toBe(true);
    expect(
      setStorageCapInputSchema.safeParse({
        storageCapBytes: -1,
        expectedRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      setStorageCapInputSchema.safeParse({
        storageCapBytes: Number.MAX_SAFE_INTEGER + 1,
        expectedRevision: 1,
      }).success,
    ).toBe(false);
  });

  it("validates storage request create, cancel, decide, and list inputs", () => {
    expect(
      createStorageRequestInputSchema.safeParse({
        requestedBytes: 1_500_000_000,
        reason: "  ต้องการพื้นที่เพิ่ม ",
      }).success,
    ).toBe(true);
    expect(createStorageRequestInputSchema.safeParse({ requestedBytes: 500_000_000 }).success).toBe(
      true,
    );
    for (const invalid of [
      { requestedBytes: -1 },
      { requestedBytes: 1.5 },
      { requestedBytes: Number.MAX_SAFE_INTEGER + 1 },
      { requestedBytes: 1_000_000, extra: true },
      { requestedBytes: 1_000_000, reason: "x".repeat(501) },
    ]) {
      expect(createStorageRequestInputSchema.safeParse(invalid).success).toBe(false);
    }
    expect(cancelStorageRequestInputSchema.safeParse({}).success).toBe(true);
    expect(cancelStorageRequestInputSchema.safeParse({ expectedRequestRevision: 2 }).success).toBe(
      true,
    );
    expect(cancelStorageRequestInputSchema.safeParse({ expectedRequestRevision: 0 }).success).toBe(
      false,
    );

    expect(
      approveStorageRequestInputSchema.safeParse({
        grantedBytes: 900_000_000,
        expectedRequestRevision: 1,
      }).success,
    ).toBe(true);
    expect(approveStorageRequestInputSchema.safeParse({ grantedBytes: 900_000_000 }).success).toBe(
      false,
    );
    expect(
      approveStorageRequestInputSchema.safeParse({
        grantedBytes: -1,
        expectedRequestRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      approveStorageRequestInputSchema.safeParse({
        grantedBytes: 900_000_000,
        expectedRequestRevision: 1,
        extra: true,
      }).success,
    ).toBe(false);
    expect(
      rejectStorageRequestInputSchema.safeParse({
        expectedRequestRevision: 1,
        reason: "งบพื้นที่ไม่พอ",
      }).success,
    ).toBe(true);
    expect(rejectStorageRequestInputSchema.safeParse({}).success).toBe(false);
    expect(
      rejectStorageRequestInputSchema.safeParse({
        expectedRequestRevision: 1,
        reason: "x".repeat(501),
      }).success,
    ).toBe(false);

    expect(
      listStorageRequestsQuerySchema.safeParse({ status: "pending", limit: "20" }).success,
    ).toBe(true);
    expect(listStorageRequestsQuerySchema.safeParse({ status: "open" }).success).toBe(false);
    expect(listStorageRequestsQuerySchema.safeParse({ unknown: "1" }).success).toBe(false);
    expect(listStorageRequestsQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
  });
});
