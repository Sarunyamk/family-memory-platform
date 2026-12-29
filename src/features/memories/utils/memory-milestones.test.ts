import { describe, expect, it } from "vitest";
import {
  OLD_MEMORY_PHOTO_AGE_YEARS,
  isOldMemoryPhoto,
  resolveMemoryAnniversaryYears,
} from "./memory-milestones";

describe("memory milestone triggers", () => {
  const today = { yearBE: 2569, month: 12, day: 29 };

  it("matches exact day/month memory anniversaries and ignores partial dates", () => {
    expect(
      resolveMemoryAnniversaryYears({ precision: "day", year: 2559, month: 12, day: 29 }, today),
    ).toBe(10);
    expect(
      resolveMemoryAnniversaryYears({ precision: "day", year: 2569, month: 12, day: 29 }, today),
    ).toBeNull();
    expect(
      resolveMemoryAnniversaryYears({ precision: "day", year: 2559, month: 12, day: 28 }, today),
    ).toBeNull();
    expect(
      resolveMemoryAnniversaryYears({ precision: "month", year: 2559, month: 12 }, today),
    ).toBeNull();
    expect(resolveMemoryAnniversaryYears({ precision: "unknown" }, today)).toBeNull();
  });

  it("marks memories at least 20 years old as old-photo reveals", () => {
    expect(OLD_MEMORY_PHOTO_AGE_YEARS).toBe(20);
    expect(isOldMemoryPhoto({ precision: "year", year: 2549 }, 2569)).toBe(true);
    expect(isOldMemoryPhoto({ precision: "month", year: 2560, month: 1 }, 2569)).toBe(false);
    expect(isOldMemoryPhoto({ precision: "day", year: 2548, month: 5, day: 1 }, 2569)).toBe(true);
    expect(isOldMemoryPhoto({ precision: "unknown" }, 2569)).toBe(false);
  });
});
