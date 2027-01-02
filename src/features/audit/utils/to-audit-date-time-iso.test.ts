import { describe, expect, it } from "vitest";
import { toAuditDateTimeIso } from "./to-audit-date-time-iso";

describe("toAuditDateTimeIso", () => {
  it("returns an empty string for blank values", () => {
    expect(toAuditDateTimeIso("", "Asia/Bangkok")).toBe("");
    expect(toAuditDateTimeIso("   ", "Asia/Bangkok")).toBe("");
  });

  it("converts a wall-clock value in the given timezone to UTC", () => {
    expect(toAuditDateTimeIso("2027-01-02T10:00", "Asia/Bangkok")).toBe("2027-01-02T03:00:00.000Z");
    expect(toAuditDateTimeIso("2027-01-02T10:00", "America/New_York")).toBe(
      "2027-01-02T15:00:00.000Z",
    );
    expect(toAuditDateTimeIso("2027-07-02T10:00", "America/New_York")).toBe(
      "2027-07-02T14:00:00.000Z",
    );
  });

  it("preserves absolute ISO values and rejects nonexistent local times", () => {
    expect(toAuditDateTimeIso("2027-01-01T00:00:00.000Z", "Asia/Bangkok")).toBe(
      "2027-01-01T00:00:00.000Z",
    );
    expect(toAuditDateTimeIso("2027-03-14T02:30", "America/New_York")).toBe("2027-03-14T02:30");
    expect(toAuditDateTimeIso("not-a-date", "Asia/Bangkok")).toBe("not-a-date");
  });
});
