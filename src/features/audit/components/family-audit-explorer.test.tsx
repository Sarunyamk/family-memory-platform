import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AuditEventView } from "../types";
import { FamilyAuditExplorer } from "./family-audit-explorer";

const event: AuditEventView = {
  auditEventId: "11111111-1111-4111-8111-111111111111",
  occurredAt: "2026-12-31T12:00:00.000Z",
  action: "family_settings_change",
  actorUserId: "22222222-2222-4222-8222-222222222222",
  actorRoleSummary: "family_owner",
  familyId: "33333333-3333-4333-8333-333333333333",
  groupId: null,
  targetType: "family",
  targetId: "33333333-3333-4333-8333-333333333333",
  outcome: "success",
  reason: null,
  requestId: "req-audit-1",
  changeSummary: { nameBefore: "ก่อน", nameAfter: "หลัง" },
};

describe("FamilyAuditExplorer", () => {
  it("renders filter controls and initial audit event details", () => {
    const html = renderToStaticMarkup(
      <FamilyAuditExplorer
        familyId="33333333-3333-4333-8333-333333333333"
        timeZone="Asia/Bangkok"
        initialEvents={[event]}
        initialPageInfo={{ nextCursor: null, hasMore: false }}
      />,
    );
    expect(html).toContain('id="family-audit-action-filter"');
    expect(html).toContain('id="family-audit-from-filter"');
    expect(html).toContain('id="family-audit-to-filter"');
    expect(html).toContain("กรองประวัติการใช้งาน");
    expect(html).toContain('id="family-audit-auto-refresh"');
    expect(html).toContain("รีเฟรชรายการ");
    expect(html).toContain("family_settings_change");
    expect(html).toContain("สำเร็จ");
    expect(html).toContain("เจ้าของครอบครัว");
    expect(html).toContain("nameAfter");
    expect(html).toContain("req-audit-1");
  });

  it("renders the initial URL action filter", () => {
    const html = renderToStaticMarkup(
      <FamilyAuditExplorer
        familyId="33333333-3333-4333-8333-333333333333"
        timeZone="Asia/Bangkok"
        initialEvents={[]}
        initialPageInfo={{ nextCursor: null, hasMore: false }}
        initialFilters={{
          action: "family_settings_change",
          familyId: "",
          from: "",
          to: "",
        }}
      />,
    );
    expect(html).toContain('value="family_settings_change"');
    expect(html).not.toContain('id="family-audit-family-filter"');
  });
});
