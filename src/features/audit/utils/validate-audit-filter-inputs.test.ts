import { describe, expect, it } from "vitest";
import { validateAuditFilterInputs } from "./validate-audit-filter-inputs";

const UUID = "11111111-1111-4111-8111-111111111111";

describe("validateAuditFilterInputs", () => {
  it("trims action and familyId and omits blank date filters", () => {
    const result = validateAuditFilterInputs({
      action: " family_settings_change ",
      familyId: ` ${UUID} `,
      from: "",
      to: "",
    });
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({ familyId: null, from: null, to: null });
    expect(result.filters).toEqual({
      action: "family_settings_change",
      familyId: UUID,
      from: "",
      to: "",
    });
  });

  it("rejects a non-UUID familyId", () => {
    const result = validateAuditFilterInputs({
      action: "",
      familyId: "not-a-uuid",
      from: "",
      to: "",
    });
    expect(result.valid).toBe(false);
    expect(result.errors.familyId).toBe("familyId ต้องเป็น UUID 36 ตัวอักษร");
    expect(result.errors.from).toBeNull();
    expect(result.errors.to).toBeNull();
  });

  it("normalizes valid dates and rejects a reversed date range", () => {
    const valid = validateAuditFilterInputs({
      action: "",
      familyId: "",
      from: "2027-01-02T10:00",
      to: "2027-01-02T10:00",
    });
    expect(valid.valid).toBe(true);
    expect(valid.filters.from).toBe(new Date("2027-01-02T10:00").toISOString());
    expect(valid.filters.to).toBe(new Date("2027-01-02T10:00").toISOString());

    const reversed = validateAuditFilterInputs({
      action: "",
      familyId: "",
      from: "2027-01-02T10:00",
      to: "2027-01-02T09:59",
    });
    expect(reversed.valid).toBe(false);
    expect(reversed.errors.to).toBe("เวลาสิ้นสุดต้องไม่ก่อนเวลาเริ่มต้น");
  });

  it("rejects invalid date values preserved by the date input normalizer", () => {
    const result = validateAuditFilterInputs({
      action: "",
      familyId: "",
      from: "not-a-date",
      to: "also-not-a-date",
    });
    expect(result.valid).toBe(false);
    expect(result.errors.from).toBe("รูปแบบวันที่และเวลาไม่ถูกต้อง");
    expect(result.errors.to).toBe("รูปแบบวันที่และเวลาไม่ถูกต้อง");
  });
});
