import { describe, expect, it } from "vitest";
import { formatQuotaBytes } from "./format-quota-bytes";

describe("formatQuotaBytes", () => {
  it("formats exact byte counts with thousands separators", () => {
    expect(formatQuotaBytes(0)).toBe("0 ไบต์");
    expect(formatQuotaBytes(1024)).toBe("1,024 ไบต์");
    expect(formatQuotaBytes(1_048_576)).toBe("1,048,576 ไบต์");
  });

  it("clamps invalid or negative values to zero", () => {
    expect(formatQuotaBytes(-50)).toBe("0 ไบต์");
    expect(formatQuotaBytes(Number.NaN)).toBe("0 ไบต์");
    expect(formatQuotaBytes(12.9)).toBe("12 ไบต์");
  });
});
