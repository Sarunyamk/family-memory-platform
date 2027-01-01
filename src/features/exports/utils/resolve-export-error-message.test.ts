import { describe, expect, it } from "vitest";
import { resolveExportErrorMessage } from "./resolve-export-error-message";

describe("resolveExportErrorMessage", () => {
  it("uses friendly Thai copy for reauth and active-slot conflicts", () => {
    expect(
      resolveExportErrorMessage({ code: "REAUTH_REQUIRED", message: "server message" }),
    ).toContain("เซสชันนี้เก่าเกินไป");
    expect(
      resolveExportErrorMessage({ code: "EXPORT_ALREADY_ACTIVE", message: "server message" }),
    ).toContain("มีไฟล์ส่งออกที่ยังใช้งานอยู่");
  });

  it("falls back to the formatted API error message", () => {
    expect(
      resolveExportErrorMessage({ code: "SERVICE_UNAVAILABLE", message: "บริการยังไม่พร้อม" }),
    ).toBe("บริการยังไม่พร้อม");
  });
});
