import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { ApiError } from "@/server/http/api-error";
import {
  buildMutationUserRateLimitKey,
  guardMutationUserRateLimit,
  MUTATION_USER_RATE_LIMIT_KEY_PREFIX,
} from "./mutation-rate-limit";

const NOW_MS = new Date("2026-12-31T00:00:00.000Z").getTime();

function fakeDb(row: { count: number; lastRequest: bigint } | null) {
  const queryRaw = vi.fn().mockResolvedValue(row ? [row] : []);
  const db = { $queryRaw: queryRaw } as unknown as PrismaClient;
  return { db, queryRaw };
}

describe("mutation user rate limit", () => {
  it("uses the 120 requests/minute/user contract bucket", () => {
    expect(AUTH_RATE_LIMITS.mutationByUser).toEqual({ windowSeconds: 60, max: 120 });
    const key = buildMutationUserRateLimitKey("11111111-1111-1111-1111-111111111111");
    expect(key).toBe("mutation-user:11111111-1111-1111-1111-111111111111");
    expect(key.startsWith(MUTATION_USER_RATE_LIMIT_KEY_PREFIX)).toBe(true);
  });

  it("skips safe methods without touching the rate-limit table", async () => {
    const { db, queryRaw } = fakeDb(null);
    await expect(
      guardMutationUserRateLimit({ method: "GET" }, db, "user-1", new Date(NOW_MS)),
    ).resolves.toBeUndefined();
    await expect(
      guardMutationUserRateLimit({ method: "HEAD" }, db, "user-1", new Date(NOW_MS)),
    ).resolves.toBeUndefined();
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it("allows mutations at or below the limit", async () => {
    const { db } = fakeDb({
      count: AUTH_RATE_LIMITS.mutationByUser.max,
      lastRequest: BigInt(NOW_MS),
    });
    await expect(
      guardMutationUserRateLimit({ method: "POST" }, db, "user-1", new Date(NOW_MS)),
    ).resolves.toBeUndefined();
  });

  it("throws 429 RATE_LIMITED with retryAfterSeconds above the limit", async () => {
    const { db } = fakeDb({
      count: AUTH_RATE_LIMITS.mutationByUser.max + 1,
      lastRequest: BigInt(NOW_MS - 1000),
    });
    let error: unknown;
    try {
      await guardMutationUserRateLimit({ method: "PATCH" }, db, "user-1", new Date(NOW_MS));
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
      retryAfterSeconds: AUTH_RATE_LIMITS.mutationByUser.windowSeconds - 1,
    });
  });
});
