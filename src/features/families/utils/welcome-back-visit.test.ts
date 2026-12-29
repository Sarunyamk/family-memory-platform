import { describe, expect, it } from "vitest";
import { shouldShowWelcomeBack } from "./welcome-back-visit";

describe("welcome back visit comparison", () => {
  it("shows on a later local calendar day and stays quiet for first/same-day visits", () => {
    const first = new Date(2026, 11, 28, 20, 30).getTime();
    const sameDayLater = new Date(2026, 11, 28, 23, 45).getTime();
    const nextDay = new Date(2026, 11, 29, 7, 15).getTime();
    expect(shouldShowWelcomeBack(null, first)).toBe(false);
    expect(shouldShowWelcomeBack(first, sameDayLater)).toBe(false);
    expect(shouldShowWelcomeBack(first, nextDay)).toBe(true);
    expect(shouldShowWelcomeBack(first, first)).toBe(false);
    expect(shouldShowWelcomeBack(Number.NaN, nextDay)).toBe(false);
    expect(shouldShowWelcomeBack(first, sameDayLater - 10_000)).toBe(false);
  });
});
