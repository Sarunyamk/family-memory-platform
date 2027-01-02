import { describe, expect, it } from "vitest";
import { validateAuditFilterInputs } from "./validate-audit-filter-inputs";

const UUID = "11111111-1111-4111-8111-111111111111";
const TIME_ZONE = "Asia/Bangkok";

describe("validateAuditFilterInputs", () => {
  it("trims action and familyId and omits blank date filters", () => {
    const result = validateAuditFilterInputs(
      {
        action: " family_settings_change ",
        familyId: ` ${UUID} `,
        from: "",
        to: "",
      },
      TIME_ZONE,
    );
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
    const result = validateAuditFilterInputs(
      {
        action: "",
        familyId: "not-a-uuid",
        from: "",
        to: "",
      },
      TIME_ZONE,
    );
    expect(result.valid).toBe(false);
    expect(result.errors.familyId).toBe("familyId ต้องเป็น UUID 36 ตัวอักษร");
    expect(result.errors.from).toBeNull();
    expect(result.errors.to).toBeNull();
  });

  it("normalizes valid dates in the requested timezone and rejects a reversed range", () => {
    const valid = validateAuditFilterInputs(
      {
        action: "",
        familyId: "",
        from: "2027-01-02T10:00",
        to: "2027-01-02T10:00",
      },
      TIME_ZONE,
    );
    expect(valid.valid).toBe(true);
    expect(valid.filters.from).toBe("2027-01-02T03:00:00.000Z");
    expect(valid.filters.to).toBe("2027-01-02T03:00:00.000Z");

    const reversed = validateAuditFilterInputs(
      {
        action: "",
        familyId: "",
        from: "2027-01-02T10:00",
        to: "2027-01-02T09:59",
      },
      TIME_ZONE,
    );
    expect(reversed.valid).toBe(false);
    expect(reversed.errors.to).toBe("เวลาสิ้นสุดต้องไม่ก่อนเวลาเริ่มต้น");
  });

  it("rejects invalid date values and nonexistent local times", () => {
    const invalid = validateAuditFilterInputs(
      {
        action: "",
        familyId: "",
        from: "not-a-date",
        to: "also-not-a-date",
      },
      TIME_ZONE,
    );
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.from).toBe("รูปแบบวันที่และเวลาไม่ถูกต้อง");
    expect(invalid.errors.to).toBe("รูปแบบวันที่และเวลาไม่ถูกต้อง");

    const nonexistent = validateAuditFilterInputs(
      {
        action: "",
        familyId: "",
        from: "2027-03-14T02:30",
        to: "",
      },
      "America/New_York",
    );
    expect(nonexistent.valid).toBe(false);
    expect(nonexistent.errors.from).toBe("รูปแบบวันที่และเวลาไม่ถูกต้อง");
  });
});
