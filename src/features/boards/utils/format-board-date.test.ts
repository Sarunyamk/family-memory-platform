import { describe, expect, it } from "vitest";
import { formatBoardDate } from "./format-board-date";

describe("formatBoardDate", () => {
  it("formats valid timestamps in Thai Buddhist era for the Family timezone", () => {
    const formatted = formatBoardDate("2026-12-29T10:00:00.000Z", "Asia/Bangkok");
    expect(formatted).not.toBe("—");
    expect(formatted).toContain("2569");
  });

  it("returns a placeholder for invalid timestamps", () => {
    expect(formatBoardDate("not-a-date", "Asia/Bangkok")).toBe("—");
  });
});
