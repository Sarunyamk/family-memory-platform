import { describe, expect, it } from "vitest";
import { SIGN_OUT_GOODBYE_DURATION_MS, getSignOutGoodbyeRemainingMs } from "./sign-out-goodbye";

describe("sign-out goodbye timing", () => {
  it("caps the farewell wave at 600ms total", () => {
    expect(SIGN_OUT_GOODBYE_DURATION_MS).toBe(600);
    expect(getSignOutGoodbyeRemainingMs({ startedAt: 1000, now: 1100, reduceMotion: false })).toBe(
      500,
    );
    expect(getSignOutGoodbyeRemainingMs({ startedAt: 1000, now: 1300, reduceMotion: false })).toBe(
      300,
    );
  });

  it("skips remaining wave when logout is already slower than the cap", () => {
    expect(getSignOutGoodbyeRemainingMs({ startedAt: 1000, now: 1700, reduceMotion: false })).toBe(
      0,
    );
    expect(getSignOutGoodbyeRemainingMs({ startedAt: 1000, now: 1000, reduceMotion: false })).toBe(
      600,
    );
  });

  it("skips the wave for reduced motion and invalid timestamps, and clamps skew to the cap", () => {
    expect(getSignOutGoodbyeRemainingMs({ startedAt: 1000, now: 1050, reduceMotion: true })).toBe(
      0,
    );
    expect(getSignOutGoodbyeRemainingMs({ startedAt: 1000, now: 900, reduceMotion: false })).toBe(
      600,
    );
    expect(
      getSignOutGoodbyeRemainingMs({ startedAt: Number.NaN, now: 1100, reduceMotion: false }),
    ).toBe(0);
    expect(
      getSignOutGoodbyeRemainingMs({
        startedAt: 1000,
        now: Number.POSITIVE_INFINITY,
        reduceMotion: false,
      }),
    ).toBe(0);
  });
});
