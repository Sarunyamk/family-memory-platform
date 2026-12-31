import { describe, expect, it } from "vitest";
import { formatStorageInputValue } from "./format-storage-input-value";

describe("formatStorageInputValue", () => {
  it("prefills MB/GB decimal inputs up to two decimals", () => {
    expect(formatStorageInputValue(0)).toEqual({ value: "0", unit: "MB" });
    expect(formatStorageInputValue(500_000_000)).toEqual({ value: "500", unit: "MB" });
    expect(formatStorageInputValue(900_000_000)).toEqual({ value: "900", unit: "MB" });
    expect(formatStorageInputValue(1_000_000_000)).toEqual({ value: "1", unit: "GB" });
    expect(formatStorageInputValue(1_100_000_000)).toEqual({ value: "1.1", unit: "GB" });
    expect(formatStorageInputValue(1_000_000)).toEqual({ value: "1", unit: "MB" });
    expect(formatStorageInputValue(1_024)).toEqual({ value: "0.01", unit: "MB" });
  });
});
