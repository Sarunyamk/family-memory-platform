import { describe, expect, it } from "vitest";
import { toAuditDateTimeIso } from "./to-audit-date-time-iso";

describe("toAuditDateTimeIso", () => {
  it("returns an empty string for blank values", () => {
    expect(toAuditDateTimeIso("")).toBe("");
    expect(toAuditDateTimeIso("   ")).toBe("");
  });

  it("normalizes datetime-local values to UTC ISO strings", () => {
    expect(toAuditDateTimeIso("2027-01-02T10:30")).toBe(new Date("2027-01-02T10:30").toISOString());
  });

  it("preserves non-empty values that cannot be parsed for server validation", () => {
    expect(toAuditDateTimeIso(" not-a-date ")).toBe("not-a-date");
  });
});
