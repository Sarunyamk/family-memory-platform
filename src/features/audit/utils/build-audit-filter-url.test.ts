import { describe, expect, it } from "vitest";
import { buildAuditFilterUrl } from "./build-audit-filter-url";

describe("buildAuditFilterUrl", () => {
  it("returns the bare pathname when no filters are applied", () => {
    expect(
      buildAuditFilterUrl("/admin/audit", { action: "", familyId: "", from: "", to: "" }),
    ).toBe("/admin/audit");
  });

  it("persists only the audit filters in stable query order", () => {
    expect(
      buildAuditFilterUrl("/admin/audit", {
        action: "family_settings_change",
        familyId: "11111111-1111-4111-8111-111111111111",
        from: "2027-01-01T00:00:00.000Z",
        to: "2027-01-02T00:00:00.000Z",
      }),
    ).toBe(
      "/admin/audit?action=family_settings_change&familyId=11111111-1111-4111-8111-111111111111&from=2027-01-01T00%3A00%3A00.000Z&to=2027-01-02T00%3A00%3A00.000Z",
    );
  });
});
