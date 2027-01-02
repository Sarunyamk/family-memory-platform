import { describe, expect, it } from "vitest";
import { parseAuditFilterSearchParams } from "./parse-audit-filter-search-params";

const UUID = "11111111-1111-4111-8111-111111111111";
const TIME_ZONE = "Asia/Bangkok";

describe("parseAuditFilterSearchParams", () => {
  it("reads and normalizes valid URL filters and ignores unrelated params", () => {
    expect(
      parseAuditFilterSearchParams(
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
      filters: {
        action: "family_settings_change",
        familyId: UUID,
        from: "2027-01-01T00:00:00.000Z",
        to: "2027-01-02T00:00:00.000Z",
      },
      invalid: false,
    });
  });

  it("uses the first value for repeated params and accepts an empty query", () => {
    expect(
      parseAuditFilterSearchParams(
        { action: ["first_action", "second_action"], from: ["", ""] },
        { allowFamilyId: true, timeZone: TIME_ZONE },
      ),
    ).toEqual({
      filters: { action: "first_action", familyId: "", from: "", to: "" },
      invalid: false,
    });
    expect(parseAuditFilterSearchParams({}, { allowFamilyId: true, timeZone: TIME_ZONE })).toEqual({
      filters: { action: "", familyId: "", from: "", to: "" },
      invalid: false,
    });
  });

  it("ignores familyId for the family-scoped viewer", () => {
    expect(
      parseAuditFilterSearchParams(
        { familyId: "not-a-uuid", action: "family_settings_change" },
        { allowFamilyId: false, timeZone: TIME_ZONE },
      ),
    ).toEqual({
      filters: { action: "family_settings_change", familyId: "", from: "", to: "" },
      invalid: false,
    });
  });

  it("marks invalid values or oversized action as invalid and drops all filters", () => {
    expect(
      parseAuditFilterSearchParams(
        { action: "valid_action", familyId: "not-a-uuid" },
        { allowFamilyId: true, timeZone: TIME_ZONE },
      ),
    ).toEqual({
      filters: { action: "", familyId: "", from: "", to: "" },
      invalid: true,
    });
    expect(
      parseAuditFilterSearchParams(
        { action: "a".repeat(101) },
        { allowFamilyId: true, timeZone: TIME_ZONE },
      ),
    ).toEqual({
      filters: { action: "", familyId: "", from: "", to: "" },
      invalid: true,
    });
    expect(
      parseAuditFilterSearchParams(
        { from: "2027-01-02T00:00:00.000Z", to: "2027-01-01T00:00:00.000Z" },
        { allowFamilyId: true, timeZone: TIME_ZONE },
      ),
    ).toEqual({
      filters: { action: "", familyId: "", from: "", to: "" },
      invalid: true,
    });
  });
});
