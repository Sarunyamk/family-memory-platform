import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AdminAuditError from "./error";

describe("AdminAuditError", () => {
  it("renders the Thai platform audit error fallback with retry and account link", () => {
    const html = renderToStaticMarkup(
      <AdminAuditError error={new Error("boom")} reset={() => {}} />,
    );
    expect(html).toContain("โหลดประวัติการใช้งานแพลตฟอร์มไม่สำเร็จ");
    expect(html).toContain("ลองใหม่อีกครั้ง");
    expect(html).toContain('href="/account"');
    expect(html).toContain("กลับไปหน้าบัญชี");
  });
});
