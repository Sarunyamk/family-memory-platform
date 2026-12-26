import { describe, expect, it } from "vitest";
import { formatMemoryEventDate } from "./format-memory-event-date";

describe("formatMemoryEventDate", () => {
  it("formats each Event Date precision in Thai Buddhist Era", () => {
    expect(formatMemoryEventDate({ precision: "unknown" })).toBe("ไม่ทราบวันที่");
    expect(formatMemoryEventDate({ precision: "year", year: 2567 })).toBe("พ.ศ. 2567");
    expect(formatMemoryEventDate({ precision: "month", year: 2567, month: 12 })).toBe("ธ.ค. 2567");
    expect(formatMemoryEventDate({ precision: "day", year: 2567, month: 12, day: 25 })).toBe(
      "25 ธ.ค. 2567",
    );
  });
});
