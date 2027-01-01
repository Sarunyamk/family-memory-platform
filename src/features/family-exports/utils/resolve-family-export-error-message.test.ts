import { describe, expect, it } from "vitest";
import { resolveFamilyExportErrorMessage } from "./resolve-family-export-error-message";

describe("resolveFamilyExportErrorMessage", () => {
  it("uses friendly Thai copy for reauth, forbidden, and active-slot conflicts", () => {
    expect(
      resolveFamilyExportErrorMessage({ code: "REAUTH_REQUIRED", message: "server message" }),
    ).toContain("เซสชันนี้เก่าเกินไป");
    expect(
      resolveFamilyExportErrorMessage({ code: "ACTION_FORBIDDEN", message: "server message" }),
    ).toContain("ไม่มีสิทธิ์ส่งออกข้อมูลครอบครัวนี้");
    expect(
      resolveFamilyExportErrorMessage({ code: "EXPORT_ALREADY_ACTIVE", message: "server message" }),
    ).toContain("มีไฟล์ส่งออกที่ยังใช้งานอยู่");
  });

  it("falls back to the formatted API error message", () => {
    expect(
      resolveFamilyExportErrorMessage({
        code: "SERVICE_UNAVAILABLE",
        message: "บริการยังไม่พร้อม",
      }),
    ).toBe("บริการยังไม่พร้อม");
  });
});
