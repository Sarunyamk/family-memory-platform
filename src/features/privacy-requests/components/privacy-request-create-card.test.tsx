import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PrivacyRequestCreateCard } from "./privacy-request-create-card";

describe("PrivacyRequestCreateCard", () => {
  it("renders all request type options, bounded summary field, and Thai guidance", () => {
    const html = renderToStaticMarkup(
      <PrivacyRequestCreateCard
        onCreate={async () => ({ ok: true, data: {} as never, requestId: "req" })}
      />,
    );
    expect(html).toContain('id="privacy-request-type"');
    for (const value of [
      "access_export",
      "correction",
      "deletion",
      "hide",
      "consent_withdraw",
      "other",
    ]) {
      expect(html).toContain(`value="${value}"`);
    }
    expect(html).toContain("ขอสำเนาข้อมูล");
    expect(html).toContain("ถอนความยินยอม");
    expect(html).toContain('id="privacy-request-summary"');
    expect(html).toContain('maxLength="1000"');
    expect(html).toContain("1,000");
    expect(html).toContain("ส่งคำขอความเป็นส่วนตัว");
    expect(html).not.toContain('role="alertdialog"');
    expect(html).not.toContain('role="status"');
  });
});
