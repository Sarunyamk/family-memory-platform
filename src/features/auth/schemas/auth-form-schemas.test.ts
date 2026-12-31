import { describe, expect, it } from "vitest";
import { changePasswordSchema } from "./change-password-schema";
import { inviteInspectFormSchema } from "./invite-inspect-form-schema";
import { inviteNewAccountSchema } from "./invite-new-account-schema";
import { loginFormSchema } from "./login-form-schema";

const VALID_TOKEN = "AbCdEfGhIjKlMnOp1234";
const VALID_PASSPHRASE = "OurRootsTest2026!";

describe("auth form schemas", () => {
  it("validates login fields without trimming the passphrase", () => {
    const parsed = loginFormSchema.safeParse({
      username: "  owner  ",
      passphrase: "  Secret2026!  ",
      rememberDevice: true,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.username).toBe("owner");
      expect(parsed.data.passphrase).toBe("  Secret2026!  ");
    }

    const empty = loginFormSchema.safeParse({
      username: "  ",
      passphrase: "",
      rememberDevice: false,
    });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues.map((issue) => issue.path.join("."))).toEqual([
        "username",
        "passphrase",
      ]);
    }
  });

  it("rejects Thai, short, and too-long login passphrases with clear messages", () => {
    const thai = loginFormSchema.safeParse({
      username: "owner",
      passphrase: "รหัสผ่านภาษาไทย2026",
      rememberDevice: false,
    });
    expect(thai.success).toBe(false);
    if (!thai.success) {
      expect(thai.error.issues[0]?.message).toContain("ภาษาอังกฤษเท่านั้น");
    }

    const short = loginFormSchema.safeParse({
      username: "owner",
      passphrase: "Abc123!",
      rememberDevice: false,
    });
    expect(short.success).toBe(false);
    if (!short.success) {
      expect(short.error.issues[0]?.message).toBe("รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร");
    }

    const long = loginFormSchema.safeParse({
      username: "owner",
      passphrase: "A1!".repeat(43),
      rememberDevice: false,
    });
    expect(long.success).toBe(false);
    if (!long.success) {
      expect(long.error.issues[0]?.message).toBe("รหัสผ่านต้องยาวไม่เกิน 128 ตัวอักษร");
    }
  });

  it("validates invite link and 6-digit activation code", () => {
    expect(
      inviteInspectFormSchema.safeParse({
        inviteLink: `http://localhost:3000/invite?token=${VALID_TOKEN}`,
        activationCode: "123456",
      }).success,
    ).toBe(true);

    const badLink = inviteInspectFormSchema.safeParse({
      inviteLink: "not-a-link",
      activationCode: "123456",
    });
    expect(badLink.success).toBe(false);
    if (!badLink.success) {
      expect(badLink.error.issues[0]?.message).toBe("ลิงก์คำเชิญไม่ถูกต้อง กรุณาตรวจสอบลิงก์ที่ได้รับ");
    }

    const badCode = inviteInspectFormSchema.safeParse({
      inviteLink: VALID_TOKEN,
      activationCode: "12345",
    });
    expect(badCode.success).toBe(false);
    if (!badCode.success) {
      expect(badCode.error.issues[0]?.message).toBe("รหัสเปิดใช้งานต้องเป็นตัวเลข 6 หลัก");
    }
  });

  it("enforces English-only passphrase policy and confirmation for new accounts", () => {
    expect(
      inviteNewAccountSchema.safeParse({
        newPassphrase: VALID_PASSPHRASE,
        confirmPassphrase: VALID_PASSPHRASE,
      }).success,
    ).toBe(true);

    const thai = inviteNewAccountSchema.safeParse({
      newPassphrase: "รหัสผ่านภาษาไทย2026",
      confirmPassphrase: "รหัสผ่านภาษาไทย2026",
    });
    expect(thai.success).toBe(false);
    if (!thai.success) {
      expect(thai.error.issues[0]?.message).toContain("ภาษาอังกฤษเท่านั้น");
    }

    const short = inviteNewAccountSchema.safeParse({
      newPassphrase: "Abc123!",
      confirmPassphrase: "Abc123!",
    });
    expect(short.success).toBe(false);
    if (!short.success) {
      expect(short.error.issues[0]?.message).toContain("อย่างน้อย 8 ตัวอักษร");
    }

    const common = inviteNewAccountSchema.safeParse({
      newPassphrase: "password",
      confirmPassphrase: "password",
    });
    expect(common.success).toBe(false);
    if (!common.success) {
      expect(common.error.issues[0]?.message).toContain("ง่ายหรือถูกใช้บ่อย");
    }

    const mismatch = inviteNewAccountSchema.safeParse({
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: "OurRootsTest2027!",
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues[0]?.message).toBe("รหัสผ่านยืนยันไม่ตรงกับรหัสผ่านใหม่");
    }
  });

  it("validates change-password fields without trimming and enforces new passphrase policy", () => {
    const valid = changePasswordSchema.safeParse({
      currentPassphrase: "OldRoots2025!",
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: VALID_PASSPHRASE,
    });
    expect(valid.success).toBe(true);

    const empty = changePasswordSchema.safeParse({
      currentPassphrase: "",
      newPassphrase: "",
      confirmPassphrase: "",
    });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues.map((issue) => issue.path.join("."))).toEqual([
        "currentPassphrase",
        "newPassphrase",
        "confirmPassphrase",
      ]);
      expect(empty.error.issues[0]?.message).toBe("กรุณากรอกรหัสผ่านปัจจุบัน");
      expect(empty.error.issues[1]?.message).toBe("กรุณาตั้งรหัสผ่านใหม่");
      expect(empty.error.issues[2]?.message).toBe("กรุณายืนยันรหัสผ่านใหม่");
    }

    const thaiCurrent = changePasswordSchema.safeParse({
      currentPassphrase: "รหัสผ่านภาษาไทย",
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: VALID_PASSPHRASE,
    });
    expect(thaiCurrent.success).toBe(false);
    if (!thaiCurrent.success) {
      expect(thaiCurrent.error.issues[0]?.path).toEqual(["currentPassphrase"]);
      expect(thaiCurrent.error.issues[0]?.message).toContain("ภาษาอังกฤษเท่านั้น");
    }

    const commonNew = changePasswordSchema.safeParse({
      currentPassphrase: "OldRoots2025!",
      newPassphrase: "password",
      confirmPassphrase: "password",
    });
    expect(commonNew.success).toBe(false);
    if (!commonNew.success) {
      expect(commonNew.error.issues[0]?.path).toEqual(["newPassphrase"]);
      expect(commonNew.error.issues[0]?.message).toContain("ง่ายหรือถูกใช้บ่อย");
    }

    const mismatch = changePasswordSchema.safeParse({
      currentPassphrase: "OldRoots2025!",
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: "OurRootsTest2027!",
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues[0]?.path).toEqual(["confirmPassphrase"]);
      expect(mismatch.error.issues[0]?.message).toBe("รหัสผ่านยืนยันไม่ตรงกับรหัสผ่านใหม่");
    }
  });
});
