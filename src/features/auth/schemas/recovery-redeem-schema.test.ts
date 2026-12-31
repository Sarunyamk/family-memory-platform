import { describe, expect, it } from "vitest";
import { recoveryRedeemSchema } from "./recovery-redeem-schema";

const VALID_PASSPHRASE = "OurRootsRecovered2026!";

describe("recoveryRedeemSchema", () => {
  it("accepts a six-digit code (trimmed) with a matching new passphrase", () => {
    const parsed = recoveryRedeemSchema.safeParse({
      code: " 123456 ",
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: VALID_PASSPHRASE,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.code).toBe("123456");
    }
  });

  it("requires a six-digit numeric recovery code", () => {
    const empty = recoveryRedeemSchema.safeParse({
      code: "   ",
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: VALID_PASSPHRASE,
    });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues[0]?.message).toBe("กรุณากรอกรหัสกู้คืน 6 หลัก");
    }

    const invalid = recoveryRedeemSchema.safeParse({
      code: "12ab56",
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: VALID_PASSPHRASE,
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.error.issues[0]?.message).toBe("รหัสกู้คืนต้องเป็นตัวเลข 6 หลัก");
    }
  });

  it("rejects weak, non-ASCII, empty, and mismatched passphrases", () => {
    const weak = recoveryRedeemSchema.safeParse({
      code: "123456",
      newPassphrase: "short",
      confirmPassphrase: "short",
    });
    expect(weak.success).toBe(false);
    if (!weak.success) {
      expect(weak.error.issues[0]?.message).toContain("อย่างน้อย 8 ตัวอักษร");
    }

    const thai = recoveryRedeemSchema.safeParse({
      code: "123456",
      newPassphrase: "รหัสผ่านภาษาไทย2026",
      confirmPassphrase: "รหัสผ่านภาษาไทย2026",
    });
    expect(thai.success).toBe(false);
    if (!thai.success) {
      expect(thai.error.issues[0]?.message).toContain("ภาษาอังกฤษเท่านั้น");
    }

    const mismatch = recoveryRedeemSchema.safeParse({
      code: "123456",
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: "OurRootsOther2026!",
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues[0]?.path).toEqual(["confirmPassphrase"]);
      expect(mismatch.error.issues[0]?.message).toBe("รหัสผ่านยืนยันไม่ตรงกับรหัสผ่านใหม่");
    }

    const emptyConfirm = recoveryRedeemSchema.safeParse({
      code: "123456",
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: "",
    });
    expect(emptyConfirm.success).toBe(false);
    if (!emptyConfirm.success) {
      expect(emptyConfirm.error.issues[0]?.message).toBe("กรุณายืนยันรหัสผ่านใหม่");
    }
  });
});
