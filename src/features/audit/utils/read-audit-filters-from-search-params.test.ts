import { describe, expect, it } from "vitest";
import { readAuditFiltersFromSearchParams } from "./read-audit-filters-from-search-params";

const UUID = "11111111-1111-4111-8111-111111111111";
const TIME_ZONE = "Asia/Bangkok";

describe("readAuditFiltersFromSearchParams", () => {
  it("reads and normalizes valid URL filters while ignoring unrelated params", () => {
    expect(
      readAuditFiltersFromSearchParams(
        {
          action: " family_settings_change ",
          familyId: UUID,
          from: "2027-01-01T00:00:00.000Z",
          to: "2027-01-02T00:00:00.000Z",
          cursor: "ignored",
          limit: "50",
        },
        { allowFamilyId: true, timeZone: TIME_ZONE },
      ),
    ).toEqual({
      action: "family_settings_change",
      familyId: UUID,
      from: "2027-01-01T00:00:00.000Z",
      to: "2027-01-02T00:00:00.000Z",
    });
  });

  it("uses the first value for repeated params", () => {
    expect(
      readAuditFiltersFromSearchParams(
        { action: ["first_action", "second_action"], from: ["", ""] },
        { allowFamilyId: true, timeZone: TIME_ZONE },
      ),
    ).toEqual({ action: "first_action", familyId: "", from: "", to: "" });
  });

  it("ignores familyId for the family-scoped viewer", () => {
    expect(
      readAuditFiltersFromSearchParams(
        { familyId: "not-a-uuid", action: "family_settings_change" },
        { allowFamilyId: false, timeZone: TIME_ZONE },
      ),
    ).toEqual({ action: "family_settings_change", familyId: "", from: "", to: "" });
  });

  it("falls back to empty filters for invalid values or oversized action", () => {
    expect(
      readAuditFiltersFromSearchParams(
        { action: "valid_action", familyId: "not-a-uuid" },
        { allowFamilyId: true, timeZone: TIME_ZONE },
      ),
    ).toEqual({ action: "", familyId: "", from: "", to: "" });
    expect(
      readAuditFiltersFromSearchParams(
        { action: "a".repeat(101) },
        { allowFamilyId: true, timeZone: TIME_ZONE },
      ),
    ).toEqual({ action: "", familyId: "", from: "", to: "" });
    expect(
      readAuditFiltersFromSearchParams(
        { from: "2027-01-02T00:00:00.000Z", to: "2027-01-01T00:00:00.000Z" },
        { allowFamilyId: true, timeZone: TIME_ZONE },
      ),
    ).toEqual({ action: "", familyId: "", from: "", to: "" });
  });
});
