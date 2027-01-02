import { describe, expect, it } from "vitest";
import { buildAuditQueryString } from "./build-audit-query-string";
import { formatAuditChangeSummary } from "./format-audit-change-summary";
import { formatAuditOccurredAt } from "./format-audit-occurred-at";
import { resolveAuditRoleLabel } from "./resolve-audit-role-label";

describe("family audit formatting helpers", () => {
  it("builds audit query strings and omits empty fields", () => {
    expect(buildAuditQueryString({})).toBe("");
    expect(
      buildAuditQueryString({ action: "family_settings_change", cursor: "abc", limit: 20 }),
    ).toBe("?action=family_settings_change&cursor=abc&limit=20");
    expect(
      buildAuditQueryString({ familyId: "11111111-1111-4111-8111-111111111111", limit: 20 }),
    ).toBe("?familyId=11111111-1111-4111-8111-111111111111&limit=20");
    expect(
      buildAuditQueryString({
        action: "family_settings_change",
        familyId: "11111111-1111-4111-8111-111111111111",
        from: "2027-01-01T00:00:00.000Z",
        to: "2027-01-02T00:00:00.000Z",
        cursor: "abc",
        limit: 20,
      }),
    ).toBe(
      "?action=family_settings_change&familyId=11111111-1111-4111-8111-111111111111&from=2027-01-01T00%3A00%3A00.000Z&to=2027-01-02T00%3A00%3A00.000Z&cursor=abc&limit=20",
    );
  });

  it("formats audit timestamps in the family timezone with a safe fallback", () => {
    const formatted = formatAuditOccurredAt("2026-12-31T12:00:00.000Z", "Asia/Bangkok");
    expect(formatted).not.toBe("—");
    expect(formatted).toContain("2569");
    expect(formatAuditOccurredAt("not-a-date", "Asia/Bangkok")).toBe("—");
  });

  it("formats redacted change summary safely", () => {
    expect(formatAuditChangeSummary({ nameBefore: "A", nameAfter: "B" })).toContain(
      '"nameAfter": "B"',
    );
    expect(formatAuditChangeSummary("plain text")).toBe("plain text");
    expect(formatAuditChangeSummary(null)).toBe("—");
  });

  it("maps member and platform roles to Thai labels", () => {
    expect(resolveAuditRoleLabel("family_owner")).toBe("เจ้าของครอบครัว");
    expect(resolveAuditRoleLabel("platform_super_admin")).toBe("ผู้ดูแลระบบแพลตฟอร์ม");
    expect(resolveAuditRoleLabel("custom_role")).toBe("custom_role");
    expect(resolveAuditRoleLabel(null)).toBeNull();
  });
});
