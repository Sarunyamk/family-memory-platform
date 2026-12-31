import { describe, expect, it } from "vitest";
import { recoveryCodeRedeemSchema } from "./recovery-code-redeem-schema";

const VALID_CODE = "A".repeat(21) + "B";
const VALID_PASSPHRASE = "OurRootsRecovered2026!";

describe("recoveryCodeRedeemSchema", () => {
  it("accepts a trimmed username, 22-character code, and matching new passphrase", () => {
    const parsed = recoveryCodeRedeemSchema.safeParse({
      username: " somchai.test ",
      code: ` ${VALID_CODE} `,
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: VALID_PASSPHRASE,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.username).toBe("somchai.test");
      expect(parsed.data.code).toBe(VALID_CODE);
    }
  });

  it("requires a valid username and a 22-character base64url recovery code", () => {
    const missing = recoveryCodeRedeemSchema.safeParse({
      username: " ",
      code: " ",
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: VALID_PASSPHRASE,
    });
    expect(missing.success).toBe(false);
    if (!missing.success) {
      expect(missing.error.issues.find((issue) => issue.path[0] === "username")?.message).toBe(
        "กรุณากรอกชื่อเข้าใช้",
      );
      expect(missing.error.issues.find((issue) => issue.path[0] === "code")?.message).toBe(
        "กรุณากรอกรหัสกู้คืน",
      );
    }

    const invalidUsername = recoveryCodeRedeemSchema.safeParse({
      username: "ab",
      code: VALID_CODE,
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: VALID_PASSPHRASE,
    });
    expect(invalidUsername.success).toBe(false);
    if (!invalidUsername.success) {
      expect(invalidUsername.error.issues[0]?.message).toContain("ชื่อเข้าใช้ต้องยาว");
    }

    const invalidCode = recoveryCodeRedeemSchema.safeParse({
      username: "somchai",
      code: "A".repeat(21) + "+",
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: VALID_PASSPHRASE,
    });
    expect(invalidCode.success).toBe(false);
    if (!invalidCode.success) {
      expect(invalidCode.error.issues[0]?.message).toContain("22 ตัวอักษร");
    }
  });

  it("rejects weak, non-ASCII, and mismatched passphrases", () => {
    const weak = recoveryCodeRedeemSchema.safeParse({
      username: "somchai",
      code: VALID_CODE,
      newPassphrase: "short",
      confirmPassphrase: "short",
    });
    expect(weak.success).toBe(false);
    if (!weak.success) {
      expect(weak.error.issues[0]?.message).toContain("อย่างน้อย 8 ตัวอักษร");
    }

    const thai = recoveryCodeRedeemSchema.safeParse({
      username: "somchai",
      code: VALID_CODE,
      newPassphrase: "รหัสผ่านภาษาไทย2026",
      confirmPassphrase: "รหัสผ่านภาษาไทย2026",
    });
    expect(thai.success).toBe(false);
    if (!thai.success) {
      expect(thai.error.issues[0]?.message).toContain("ภาษาอังกฤษเท่านั้น");
    }

    const mismatch = recoveryCodeRedeemSchema.safeParse({
      username: "somchai",
      code: VALID_CODE,
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: "OurRootsOther2026!",
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues[0]?.path).toEqual(["confirmPassphrase"]);
      expect(mismatch.error.issues[0]?.message).toBe("รหัสผ่านยืนยันไม่ตรงกับรหัสผ่านใหม่");
    }

    const emptyConfirm = recoveryCodeRedeemSchema.safeParse({
      username: "somchai",
      code: VALID_CODE,
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: "",
    });
    expect(emptyConfirm.success).toBe(false);
    if (!emptyConfirm.success) {
      expect(emptyConfirm.error.issues[0]?.message).toBe("กรุณายืนยันรหัสผ่านใหม่");
    }
  });
});
