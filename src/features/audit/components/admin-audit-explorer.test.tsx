import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AuditEventView } from "../types";
import { AdminAuditExplorer } from "./admin-audit-explorer";

const event: AuditEventView = {
  auditEventId: "11111111-1111-4111-8111-111111111111",
  occurredAt: "2027-01-02T12:00:00.000Z",
  action: "account_password_change",
  actorUserId: "22222222-2222-4222-8222-222222222222",
  actorRoleSummary: "platform_super_admin",
  familyId: null,
  groupId: null,
  targetType: "user",
  targetId: "22222222-2222-4222-8222-222222222222",
  outcome: "success",
  reason: null,
  requestId: "req-admin-audit-1",
  changeSummary: { source: "self_service" },
};

describe("AdminAuditExplorer", () => {
  it("renders the admin filter and initial platform audit event", () => {
    const html = renderToStaticMarkup(
      <AdminAuditExplorer
        initialEvents={[event]}
        initialPageInfo={{ nextCursor: null, hasMore: false }}
      />,
    );
    expect(html).toContain('id="admin-audit-action-filter"');
    expect(html).toContain('id="admin-audit-family-filter"');
    expect(html).toContain('id="admin-audit-from-filter"');
    expect(html).toContain('id="admin-audit-to-filter"');
    expect(html).toContain('id="admin-audit-auto-refresh"');
    expect(html).toContain("อัปเดตอัตโนมัติทุก 30 วินาที");
    expect(html).toContain("รีเฟรชรายการ");
    expect(html).toContain("account_password_change");
    expect(html).toContain("req-admin-audit-1");
    expect(html).toContain("ผู้ดูแลระบบแพลตฟอร์ม");
  });

  it("renders initial URL filters in the action and familyId inputs", () => {
    const html = renderToStaticMarkup(
      <AdminAuditExplorer
        initialEvents={[]}
        initialPageInfo={{ nextCursor: null, hasMore: false }}
        initialFilters={{
          action: "family_settings_change",
          familyId: "33333333-3333-4333-8333-333333333333",
          from: "2027-01-01T00:00:00.000Z",
          to: "2027-01-02T00:00:00.000Z",
        }}
      />,
    );
    expect(html).toContain('value="family_settings_change"');
    expect(html).toContain('value="33333333-3333-4333-8333-333333333333"');
    expect(html).toContain('id="admin-audit-from-filter"');
    expect(html).toContain('id="admin-audit-to-filter"');
  });

  it("shows the admin empty description when no events are loaded", () => {
    const html = renderToStaticMarkup(
      <AdminAuditExplorer
        initialEvents={[]}
        initialPageInfo={{ nextCursor: null, hasMore: false }}
      />,
    );
    expect(html).toContain("ยังไม่มีเหตุการณ์ที่ถูกบันทึกไว้ในระบบแพลตฟอร์ม");
  });
});
