import { describe, expect, it } from "vitest";
import {
  computeSessionPolicy,
  evaluateSessionPolicy,
  isFreshSession,
  isRememberedSessionLifetime,
} from "./session-policy";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("session policy", () => {
  const issuedAt = new Date("2026-12-23T00:00:00.000Z");

  it("computes remembered and non-remembered windows", () => {
    expect(computeSessionPolicy(true, issuedAt)).toEqual({
      rememberDevice: true,
      absoluteExpiresAt: new Date(issuedAt.getTime() + 30 * DAY),
      idleExpiresAt: new Date(issuedAt.getTime() + 14 * DAY),
      lastActivityAt: issuedAt,
    });

    expect(computeSessionPolicy(false, issuedAt)).toEqual({
      rememberDevice: false,
      absoluteExpiresAt: new Date(issuedAt.getTime() + 12 * HOUR),
      idleExpiresAt: new Date(issuedAt.getTime() + 1 * HOUR),
      lastActivityAt: issuedAt,
    });
  });

  it("enforces remembered idle/absolute boundaries and caps next idle at absolute", () => {
    const policy = computeSessionPolicy(true, issuedAt);

    const day13 = evaluateSessionPolicy(policy, new Date(issuedAt.getTime() + 13 * DAY));
    expect(day13.active).toBe(true);
    if (day13.active) {
      expect(day13.nextIdleExpiresAt).toEqual(new Date(issuedAt.getTime() + 27 * DAY));
      expect(day13.cappedByAbsolute).toBe(false);
    }

    const nearAbsolute = {
      ...policy,
      idleExpiresAt: new Date(issuedAt.getTime() + 27 * DAY),
    };
    const day20 = evaluateSessionPolicy(nearAbsolute, new Date(issuedAt.getTime() + 20 * DAY));
    expect(day20.active).toBe(true);
    if (day20.active) {
      expect(day20.nextIdleExpiresAt).toEqual(policy.absoluteExpiresAt);
      expect(day20.cappedByAbsolute).toBe(true);
    }

    const day30 = evaluateSessionPolicy(policy, new Date(issuedAt.getTime() + 30 * DAY));
    expect(day30).toEqual({ active: false, reason: "absolute_expired" });
  });

  it("expires non-remembered sessions after idle 1h or absolute 12h", () => {
    const policy = computeSessionPolicy(false, issuedAt);

    const at30m = evaluateSessionPolicy(policy, new Date(issuedAt.getTime() + 30 * MINUTE));
    expect(at30m.active).toBe(true);
    if (at30m.active) {
      expect(at30m.nextIdleExpiresAt).toEqual(new Date(issuedAt.getTime() + 90 * MINUTE));
    }

    const extended = {
      ...policy,
      idleExpiresAt: new Date(issuedAt.getTime() + 90 * MINUTE),
    };
    expect(evaluateSessionPolicy(extended, new Date(issuedAt.getTime() + 89 * MINUTE)).active).toBe(
      true,
    );
    expect(evaluateSessionPolicy(extended, new Date(issuedAt.getTime() + 90 * MINUTE))).toEqual({
      active: false,
      reason: "idle_expired",
    });

    const nearAbsolute = {
      ...policy,
      idleExpiresAt: new Date(issuedAt.getTime() + 12 * HOUR),
    };
    expect(
      evaluateSessionPolicy(nearAbsolute, new Date(issuedAt.getTime() + 12 * HOUR + 1000)),
    ).toEqual({ active: false, reason: "absolute_expired" });
  });

  it("detects Better Auth remembered lifetime and freshness", () => {
    expect(isRememberedSessionLifetime(issuedAt, new Date(issuedAt.getTime() + DAY))).toBe(false);
    expect(isRememberedSessionLifetime(issuedAt, new Date(issuedAt.getTime() + 30 * DAY))).toBe(
      true,
    );
    expect(isFreshSession(issuedAt, new Date(issuedAt.getTime() + 10 * MINUTE), 600)).toBe(false);
    expect(isFreshSession(issuedAt, new Date(issuedAt.getTime() + 9 * MINUTE), 600)).toBe(true);
  });
});
