import { describe, expect, it } from "vitest";
import { resolveChangePasswordError } from "./resolve-change-password-error";

describe("resolveChangePasswordError", () => {
  it("maps a normalized 400 to the wrong current passphrase field", () => {
    expect(
      resolveChangePasswordError({
        code: "MALFORMED_REQUEST",
        message: "รูปแบบคำขอไม่ถูกต้อง",
      }),
    ).toEqual({ field: "currentPassphrase", message: "รหัสผ่านปัจจุบันไม่ถูกต้อง" });
  });

  it("maps unusable sessions to a sign-in-again message", () => {
    expect(
      resolveChangePasswordError({
        code: "INVALID_CREDENTIALS",
        message: "ชื่อเข้าใช้หรือรหัสผ่านไม่ถูกต้อง",
      }),
    ).toEqual({ field: null, message: "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง" });
    expect(
      resolveChangePasswordError({ code: "UNAUTHENTICATED", message: "กรุณาเข้าสู่ระบบ" }),
    ).toEqual({ field: null, message: "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง" });
  });

  it("keeps rate-limit and generic notices formatted", () => {
    expect(
      resolveChangePasswordError({
        code: "RATE_LIMITED",
        message: "มีคำขอมากเกินไป",
        retryAfterSeconds: 30,
      }),
    ).toEqual({
      field: null,
      message: "มีคำขอมากเกินไป (ลองใหม่อีกครั้งใน 30 วินาที)",
    });
    expect(
      resolveChangePasswordError({
        code: "INTERNAL_ERROR",
        message: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง",
      }),
    ).toEqual({
      field: null,
      message: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง",
    });
  });
});
