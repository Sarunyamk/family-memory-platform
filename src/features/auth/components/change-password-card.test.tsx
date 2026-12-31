import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChangePasswordCard } from "./change-password-card";

describe("ChangePasswordCard", () => {
  it("renders labelled passphrase fields, policy note, and submit action", () => {
    const html = renderToStaticMarkup(<ChangePasswordCard />);
    expect(html).toContain("เปลี่ยนรหัสผ่าน");
    expect(html).toContain('id="change-password-current"');
    expect(html).toContain('id="change-password-new"');
    expect(html).toContain('id="change-password-confirm"');
    expect(html).toContain('autoComplete="current-password"');
    expect(html).toContain('autoComplete="new-password"');
    expect(html).toContain("บันทึกรหัสผ่านใหม่");
    expect(html).toContain("ออกจากระบบอุปกรณ์อื่นทั้งหมด");
    expect(html.match(/>แสดง<\/button>/g)?.length).toBe(3);
  });
});
