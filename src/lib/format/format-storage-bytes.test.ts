import { describe, expect, it } from "vitest";
import { formatStorageBytes } from "./format-storage-bytes";

describe("formatStorageBytes", () => {
  it("formats small values as exact bytes only", () => {
    expect(formatStorageBytes(0)).toBe("0 ไบต์");
    expect(formatStorageBytes(1_024)).toBe("1,024 ไบต์");
    expect(formatStorageBytes(999_999)).toBe("999,999 ไบต์");
  });

  it("formats decimal MB/GB with up to two decimals plus exact bytes", () => {
    expect(formatStorageBytes(1_000_000)).toBe("1 MB (1,000,000 ไบต์)");
    expect(formatStorageBytes(1_048_576)).toBe("1.05 MB (1,048,576 ไบต์)");
    expect(formatStorageBytes(1_500_000)).toBe("1.5 MB (1,500,000 ไบต์)");
    expect(formatStorageBytes(500_000_000)).toBe("500 MB (500,000,000 ไบต์)");
    expect(formatStorageBytes(1_100_000_000)).toBe("1.1 GB (1,100,000,000 ไบต์)");
    expect(formatStorageBytes(4_000_000_000)).toBe("4 GB (4,000,000,000 ไบต์)");
  });

  it("clamps invalid or negative values to zero", () => {
    expect(formatStorageBytes(-1)).toBe("0 ไบต์");
    expect(formatStorageBytes(Number.NaN)).toBe("0 ไบต์");
  });
});
