import { describe, expect, it } from "vitest";
import {
  canCreateQuotaItem,
  computeQuotaRemaining,
  computeStorageRemainingBytes,
  doesCeilingSatisfyRequest,
} from "./quota-rules";

describe("quota and storage rules", () => {
  it("computes remaining count quota and blocks only at/over ceiling", () => {
    expect(computeQuotaRemaining(0, 5)).toBe(5);
    expect(computeQuotaRemaining(4, 5)).toBe(1);
    expect(computeQuotaRemaining(5, 5)).toBe(0);
    expect(computeQuotaRemaining(8, 5)).toBe(0);
    expect(canCreateQuotaItem(4, 5)).toBe(true);
    expect(canCreateQuotaItem(5, 5)).toBe(false);
    expect(canCreateQuotaItem(8, 5)).toBe(false);
    expect(canCreateQuotaItem(0, 0)).toBe(false);
  });

  it("closes a pending request only when the new ceiling reaches the requested total", () => {
    expect(doesCeilingSatisfyRequest(10, 8)).toBe(false);
    expect(doesCeilingSatisfyRequest(10, 10)).toBe(true);
    expect(doesCeilingSatisfyRequest(10, 12)).toBe(true);
  });

  it("computes storage remaining bytes including reservations and pending cleanup", () => {
    expect(computeStorageRemainingBytes(null, 100n, 20n, 5n)).toBeNull();
    expect(computeStorageRemainingBytes(500n, 100n, 20n, 5n)).toBe(375n);
    expect(computeStorageRemainingBytes(100n, 100n, 20n, 5n)).toBe(0n);
    expect(computeStorageRemainingBytes(0n, 0n, 0n, 0n)).toBe(0n);
  });
});
