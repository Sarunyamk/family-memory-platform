import { describe, expect, it } from "vitest";
import { quotaRequestFormSchema } from "./quota-request-form-schema";

describe("quotaRequestFormSchema", () => {
  it("accepts a feature with a non-negative integer ceiling text and optional reason", () => {
    const parsed = quotaRequestFormSchema.safeParse({
      feature: "boards",
      requestedCeiling: "10",
      reason: "  ต้องการจัดบอร์ดงานรวมญาติ  ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.reason).toBe("ต้องการจัดบอร์ดงานรวมญาติ");
    }
  });

  it("rejects empty, negative, decimal, or out-of-range ceilings and long reasons", () => {
    for (const requestedCeiling of ["", "-1", "2.5", "2147483648", "abc"]) {
      const parsed = quotaRequestFormSchema.safeParse({
        feature: "memories",
        requestedCeiling,
        reason: "",
      });
      expect(parsed.success).toBe(false);
    }
    const longReason = quotaRequestFormSchema.safeParse({
      feature: "capsules",
      requestedCeiling: "6",
      reason: "ก".repeat(501),
    });
    expect(longReason.success).toBe(false);
  });
});
