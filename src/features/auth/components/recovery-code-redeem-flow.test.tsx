import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RecoveryCodeRedeemFlow } from "./recovery-code-redeem-flow";
import { RecoveryCodeRedeemSuccessCard } from "./recovery-code-redeem-success-card";

const codes = Array.from(
  { length: 10 },
  (_, index) => `${String.fromCharCode(65 + index).repeat(21)}A`,
);

describe("RecoveryCodeRedeemFlow", () => {
  it("renders the public recovery code form with username, code, and new passphrase fields", () => {
    const html = renderToStaticMarkup(<RecoveryCodeRedeemFlow />);
    expect(html).toContain("กรอกรหัสกู้คืนเพื่อตั้งรหัสผ่านใหม่");
    expect(html).toContain('id="recovery-codes-username"');
    expect(html).toContain('autoComplete="username"');
    expect(html).toContain('id="recovery-codes-code"');
    expect(html).toContain('autoComplete="one-time-code"');
    expect(html).toContain('id="recovery-codes-new-passphrase"');
    expect(html).toContain('id="recovery-codes-confirm-passphrase"');
    expect(html).toContain("รหัส 22 ตัวอักษร");
    expect(html).toContain("ออกชุดรหัสใหม่ 10 รหัส");
    expect(html).toContain("กู้คืนบัญชีและตั้งรหัสผ่านใหม่");
    expect(html).not.toContain("กู้คืนบัญชีแล้ว");
  });
});

describe("RecoveryCodeRedeemSuccessCard", () => {
  it("shows the new ten-code batch once with copy-all and a login link", () => {
    const html = renderToStaticMarkup(
      <RecoveryCodeRedeemSuccessCard
        issued={{ recovered: true, recoveryCodes: codes, count: 10 }}
      />,
    );
    expect(html).toContain("กู้คืนบัญชีแล้ว");
    expect(html).toContain("ทุกอุปกรณ์เดิมถูกออกจากระบบแล้ว");
    expect(html).toContain("บันทึกรหัสกู้คืนชุดใหม่ 10 รหัสนี้ไว้ในที่ปลอดภัย");
    expect(html).toContain('aria-label="รายการรหัสกู้คืน 10 รหัส"');
    expect(html.match(/<li/g)?.length).toBe(10);
    for (const code of codes) expect(html).toContain(code);
    expect(html).toContain("คัดลอกรหัสทั้งหมด");
    expect(html).toContain('href="/login"');
    expect(html).toContain("ไปหน้าเข้าสู่ระบบ");
    expect(html).toContain('role="status"');
    expect(html).not.toContain('id="recovery-codes-code"');
  });
});
