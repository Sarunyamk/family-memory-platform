import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { ApiError } from "@/server/http/api-error";
import {
  guardMediaAccessUserRateLimit,
  MEDIA_ACCESS_BURST_USER_RATE_LIMIT_KEY_PREFIX,
  MEDIA_ACCESS_USER_RATE_LIMIT_KEY_PREFIX,
} from "./media-access-rate-limit";

const NOW_MS = new Date("2026-12-31T00:00:00.000Z").getTime();

function fakeDb(rows: Array<{ count: number; lastRequest: bigint } | null>) {
  const queryRaw = vi.fn();
  for (const row of rows) {
    queryRaw.mockResolvedValueOnce(row ? [row] : []);
  }
  const db = { $queryRaw: queryRaw } as unknown as PrismaClient;
  return { db, queryRaw };
}

function rowAt(count: number) {
  return { count, lastRequest: BigInt(NOW_MS) };
}

describe("media access user rate limit", () => {
  it("uses the 300/min + 30/10s read-like media buckets", () => {
    expect(AUTH_RATE_LIMITS.mediaAccessByUser).toEqual({ windowSeconds: 60, max: 300 });
    expect(AUTH_RATE_LIMITS.mediaAccessBurstByUser).toEqual({ windowSeconds: 10, max: 30 });
    expect(MEDIA_ACCESS_USER_RATE_LIMIT_KEY_PREFIX).toBe("media-access-user:");
    expect(MEDIA_ACCESS_BURST_USER_RATE_LIMIT_KEY_PREFIX).toBe("media-access-burst-user:");
  });

  it("allows requests below both limits", async () => {
    const { db, queryRaw } = fakeDb([rowAt(1), rowAt(1)]);
    await expect(
      guardMediaAccessUserRateLimit(db, "user-1", new Date(NOW_MS)),
    ).resolves.toBeUndefined();
    expect(queryRaw).toHaveBeenCalledTimes(2);
  });

  it("throws 429 when the 300/min cap is exceeded without touching the burst bucket", async () => {
    const { db, queryRaw } = fakeDb([rowAt(301)]);
    await expect(
      guardMediaAccessUserRateLimit(db, "user-1", new Date(NOW_MS)),
    ).rejects.toMatchObject({ status: 429, code: "RATE_LIMITED" });
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("throws 429 when the 30/10s burst cap is exceeded", async () => {
    const { db } = fakeDb([rowAt(1), rowAt(31)]);
    let error: unknown;
    try {
      await guardMediaAccessUserRateLimit(db, "user-1", new Date(NOW_MS));
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
      retryAfterSeconds: AUTH_RATE_LIMITS.mediaAccessBurstByUser.windowSeconds,
    });
  });
});
