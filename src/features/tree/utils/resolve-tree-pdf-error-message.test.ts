import { describe, expect, it } from "vitest";
import { resolveTreePdfErrorMessage } from "./resolve-tree-pdf-error-message";

describe("resolveTreePdfErrorMessage", () => {
  it("maps authz, reauth, active-slot, and rate-limit errors to friendly Thai copy", () => {
    expect(
      resolveTreePdfErrorMessage({ code: "REAUTH_REQUIRED", message: "server message" }),
    ).toContain("เซสชันนี้เก่าเกินไป");
    expect(
      resolveTreePdfErrorMessage({ code: "ACTION_FORBIDDEN", message: "server message" }),
    ).toContain("ไม่มีสิทธิ์เข้าถึงผังครอบครัวนี้");
    expect(
      resolveTreePdfErrorMessage({ code: "NOT_FOUND_OR_NO_ACCESS", message: "server message" }),
    ).toContain("ไม่มีสิทธิ์เข้าถึงผังครอบครัวนี้");
    expect(
      resolveTreePdfErrorMessage({ code: "EXPORT_ALREADY_ACTIVE", message: "server message" }),
    ).toContain("มีไฟล์ส่งออกที่ยังใช้งานอยู่");
    expect(
      resolveTreePdfErrorMessage({ code: "RATE_LIMITED", message: "server message" }),
    ).toContain("ส่งคำขอถี่เกินไป");
  });

  it("falls back to the formatted API error message", () => {
    expect(
      resolveTreePdfErrorMessage({ code: "SERVICE_UNAVAILABLE", message: "บริการยังไม่พร้อม" }),
    ).toBe("บริการยังไม่พร้อม");
  });
});
