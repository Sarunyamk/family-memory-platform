import { describe, expect, it } from "vitest";
import { inviteInspectFormSchema } from "./invite-inspect-form-schema";
import { inviteNewAccountSchema } from "./invite-new-account-schema";
import { loginFormSchema } from "./login-form-schema";

const VALID_TOKEN = "AbCdEfGhIjKlMnOp1234";
const VALID_PASSPHRASE = "รหัสผ่านทดสอบภาษาไทย2026";

describe("auth form schemas", () => {
  it("validates login fields without trimming the passphrase", () => {
    const parsed = loginFormSchema.safeParse({
      username: "  owner  ",
      passphrase: "  secret  ",
      rememberDevice: true,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.username).toBe("owner");
      expect(parsed.data.passphrase).toBe("  secret  ");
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

  it("enforces passphrase policy and confirmation for new accounts", () => {
    expect(
      inviteNewAccountSchema.safeParse({
        newPassphrase: VALID_PASSPHRASE,
        confirmPassphrase: VALID_PASSPHRASE.normalize("NFD"),
      }).success,
    ).toBe(true);

    const short = inviteNewAccountSchema.safeParse({
      newPassphrase: "สั้นเกินไป",
      confirmPassphrase: "สั้นเกินไป",
    });
    expect(short.success).toBe(false);
    if (!short.success) {
      expect(short.error.issues[0]?.message).toContain("อย่างน้อย 15 ตัวอักษร");
    }

    const common = inviteNewAccountSchema.safeParse({
      newPassphrase: "111111111111111",
      confirmPassphrase: "111111111111111",
    });
    expect(common.success).toBe(false);
    if (!common.success) {
      expect(common.error.issues[0]?.message).toContain("ง่ายหรือถูกใช้บ่อย");
    }

    const mismatch = inviteNewAccountSchema.safeParse({
      newPassphrase: VALID_PASSPHRASE,
      confirmPassphrase: "รหัสผ่านทดสอบภาษาไทย2027",
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues[0]?.message).toBe("รหัสผ่านยืนยันไม่ตรงกับรหัสผ่านใหม่");
    }
  });
});
