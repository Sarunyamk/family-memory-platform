import { describe, expect, it } from "vitest";
import { isMemoryRetagBlocked } from "./tag-guard";

describe("memory tag self-untag guard", () => {
  it("allows tagging when no self-untag guard exists", () => {
    expect(isMemoryRetagBlocked(null)).toBe(false);
    expect(isMemoryRetagBlocked({ selfUntaggedAt: null, reconsentedAt: null })).toBe(false);
  });

  it("blocks re-tagging after self-untag until consent is recorded", () => {
    const untaggedAt = new Date("2026-12-25T10:00:00.000Z");
    expect(isMemoryRetagBlocked({ selfUntaggedAt: untaggedAt, reconsentedAt: null })).toBe(true);
    expect(
      isMemoryRetagBlocked({
        selfUntaggedAt: untaggedAt,
        reconsentedAt: new Date("2026-12-25T09:59:59.000Z"),
      }),
    ).toBe(true);
  });

  it("allows tagging after a fresh consent at or after self-untag", () => {
    const untaggedAt = new Date("2026-12-25T10:00:00.000Z");
    expect(
      isMemoryRetagBlocked({
        selfUntaggedAt: untaggedAt,
        reconsentedAt: new Date("2026-12-25T10:00:00.000Z"),
      }),
    ).toBe(false);
    expect(
      isMemoryRetagBlocked({
        selfUntaggedAt: untaggedAt,
        reconsentedAt: new Date("2026-12-25T10:05:00.000Z"),
      }),
    ).toBe(false);
  });
});
