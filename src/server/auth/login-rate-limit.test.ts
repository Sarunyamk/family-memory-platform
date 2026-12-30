import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import {
  buildLoginAccountRateLimitKey,
  checkLoginAccountRateLimit,
  clearLoginAccountFailures,
  LOGIN_ACCOUNT_RATE_LIMIT_KEY_PREFIX,
  recordLoginAccountFailure,
} from "./login-rate-limit";

const SECRET = "test-secret-0123456789-abcdef0123456789";

describe("login account rate limit", () => {
  it("uses the confirmed 5 failures/15m account bucket and 30/15m per-IP bucket", () => {
    expect(AUTH_RATE_LIMITS.loginByAccount).toEqual({ windowSeconds: 15 * 60, max: 5 });
    expect(AUTH_RATE_LIMITS.loginByIp).toEqual({ windowSeconds: 15 * 60, max: 30 });
  });

  it("derives an opaque deterministic HMAC key per username and secret", () => {
    const key = buildLoginAccountRateLimitKey("alice", SECRET);
    expect(key.startsWith(LOGIN_ACCOUNT_RATE_LIMIT_KEY_PREFIX)).toBe(true);
    expect(key).toBe(buildLoginAccountRateLimitKey("alice", SECRET));
    expect(key).not.toContain("alice");
    expect(key).not.toBe(buildLoginAccountRateLimitKey("bob", SECRET));
    expect(key).not.toBe(buildLoginAccountRateLimitKey("alice", `${SECRET}-other`));
  });

  it("checks lockout status and clears failures by the same opaque key", async () => {
    const findUnique = vi.fn().mockResolvedValue({
      count: AUTH_RATE_LIMITS.loginByAccount.max,
      lastRequest: BigInt(Date.now() - 1000),
    });
    const deleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const db = {
      rateLimit: { findUnique, deleteMany },
    } as unknown as PrismaClient;

    const status = await checkLoginAccountRateLimit(db, { username: "alice", secret: SECRET });
    expect(status.limited).toBe(true);
    expect(status.retryAfterSeconds).toBeGreaterThan(0);
    const expectedKey = buildLoginAccountRateLimitKey("alice", SECRET);
    expect(findUnique).toHaveBeenCalledWith({
      where: { key: expectedKey },
      select: { count: true, lastRequest: true },
    });

    await clearLoginAccountFailures(db, { username: "alice", secret: SECRET });
    expect(deleteMany).toHaveBeenCalledWith({ where: { key: expectedKey } });
  });

  it("records a failed attempt and reports lockout at the max threshold", async () => {
    const lastRequest = BigInt(Date.now());
    const queryRaw = vi
      .fn()
      .mockResolvedValue([{ count: AUTH_RATE_LIMITS.loginByAccount.max, lastRequest }]);
    const db = { $queryRaw: queryRaw } as unknown as PrismaClient;

    const result = await recordLoginAccountFailure(db, { username: "alice", secret: SECRET });
    expect(result).toMatchObject({
      limited: true,
      count: AUTH_RATE_LIMITS.loginByAccount.max,
    });
    expect(result.retryAfterSeconds).toBeGreaterThan(0);
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });
});
