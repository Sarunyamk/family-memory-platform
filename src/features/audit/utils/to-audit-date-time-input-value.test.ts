import { describe, expect, it } from "vitest";
import { toAuditDateTimeInputValue } from "./to-audit-date-time-input-value";

describe("toAuditDateTimeInputValue", () => {
  it("returns an empty string for blank or invalid values", () => {
    expect(toAuditDateTimeInputValue("", "Asia/Bangkok")).toBe("");
    expect(toAuditDateTimeInputValue("  ", "Asia/Bangkok")).toBe("");
    expect(toAuditDateTimeInputValue("not-a-date", "Asia/Bangkok")).toBe("");
  });

  it("formats an ISO instant in the requested timezone", () => {
    expect(toAuditDateTimeInputValue("2027-01-01T00:00:00.000Z", "Asia/Bangkok")).toBe(
      "2027-01-01T07:00",
    );
    expect(toAuditDateTimeInputValue("2027-01-02T15:00:00.000Z", "America/New_York")).toBe(
      "2027-01-02T10:00",
    );
  });
});
