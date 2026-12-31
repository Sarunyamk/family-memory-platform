import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RecoveryHelpCard } from "./recovery-help-card";
import { RecoveryRedeemFlow } from "./recovery-redeem-flow";
import { RecoveryRedeemSuccessCard } from "./recovery-redeem-success-card";

describe("RecoveryRedeemFlow", () => {
  it("renders the redeem form without embedding any token in markup", () => {
    const html = renderToStaticMarkup(<RecoveryRedeemFlow />);
    expect(html).toContain("ตั้งรหัสผ่านใหม่");
    expect(html).toContain("กรอกรหัสกู้คืน 6 หลักที่ได้รับจากผู้ดูแลระบบ");
    expect(html).toContain('id="recovery-code"');
    expect(html).toContain('inputMode="numeric"');
    expect(html).toContain('autoComplete="one-time-code"');
    expect(html).toContain('id="recovery-new-passphrase"');
    expect(html).toContain('id="recovery-confirm-passphrase"');
    expect(html).toContain("ทุกอุปกรณ์ที่เข้าสู่ระบบบัญชีนี้จะถูกออกจากระบบ");
    expect(html).toContain("ตั้งรหัสผ่านใหม่");
  });
});

describe("RecoveryRedeemSuccessCard", () => {
  it("shows the success state and a login link", () => {
    const html = renderToStaticMarkup(<RecoveryRedeemSuccessCard />);
    expect(html).toContain("ตั้งรหัสผ่านใหม่แล้ว");
    expect(html).toContain("ทุกอุปกรณ์ถูกออกจากระบบแล้ว");
    expect(html).toContain('href="/login"');
    expect(html).toContain("ไปหน้าเข้าสู่ระบบ");
    expect(html).toContain('role="status"');
  });
});

describe("RecoveryHelpCard", () => {
  it("explains that a recovery link and code from the admin are required", () => {
    const html = renderToStaticMarkup(<RecoveryHelpCard />);
    expect(html).toContain("ต้องมีลิงก์และรหัสกู้คืนจากผู้ดูแลระบบ");
    expect(html).not.toContain("ยังไม่เปิด");
  });

  it("links to the self-service recovery codes redemption page", () => {
    const html = renderToStaticMarkup(<RecoveryHelpCard />);
    expect(html).toContain("มีรหัสกู้คืน 10 หลักอยู่แล้ว?");
    expect(html).toContain('href="/recovery/codes"');
    expect(html).toContain("ใช้รหัสกู้คืน 10 หลัก");
  });
});
