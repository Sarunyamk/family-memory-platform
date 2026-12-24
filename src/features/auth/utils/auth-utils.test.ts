import { describe, expect, it } from "vitest";
import { buildInviteHref } from "./build-invite-href";
import { buildLoginHref } from "./build-login-href";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { mapFieldErrors } from "./map-field-errors";
import { resolveFamilyRoleLabel } from "@/lib/labels/resolve-family-role-label";
import { resolvePassphraseErrorMessage } from "./resolve-passphrase-error-message";

describe("auth utility helpers", () => {
  it("builds encoded login and invite links with safe next paths", () => {
    expect(buildInviteHref("AbCdEfGhIjKlMnOp1234")).toBe("/invite?token=AbCdEfGhIjKlMnOp1234");
    expect(buildLoginHref("/invite?token=AbCdEfGhIjKlMnOp1234")).toBe(
      "/login?next=%2Finvite%3Ftoken%3DAbCdEfGhIjKlMnOp1234",
    );
    expect(buildLoginHref("https://evil.example")).toBe("/login?next=%2F");
  });

  it("formats API errors and maps field errors", () => {
    expect(formatApiErrorNotice({ code: "RATE_LIMITED", message: "มีคำขอมากเกินไป" })).toBe(
      "มีคำขอมากเกินไป",
    );
    expect(
      formatApiErrorNotice({
        code: "RATE_LIMITED",
        message: "มีคำขอมากเกินไป",
        retryAfterSeconds: 12.2,
      }),
    ).toBe("มีคำขอมากเกินไป (ลองใหม่อีกครั้งใน 13 วินาที)");

    expect(
      mapFieldErrors([
        { field: "newPassphrase", code: "TOO_SHORT" },
        { field: "newPassphrase", code: "TOO_COMMON" },
        { field: "other", code: "X" },
      ]),
    ).toEqual({ newPassphrase: "TOO_SHORT", other: "X" });
  });

  it("resolves passphrase and family role labels from central catalogs", () => {
    expect(resolvePassphraseErrorMessage(undefined)).toBeUndefined();
    expect(resolvePassphraseErrorMessage("TOO_COMMON")).toContain("ง่ายหรือถูกใช้บ่อย");
    expect(resolvePassphraseErrorMessage("SOMETHING_NEW")).toBe("ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง");
    expect(resolveFamilyRoleLabel("family_editor")).toBe("ผู้แก้ไข");
    expect(resolveFamilyRoleLabel("custom_role")).toBe("custom_role");
  });
});
