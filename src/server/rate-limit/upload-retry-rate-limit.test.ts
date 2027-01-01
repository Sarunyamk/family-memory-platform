import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { ApiError } from "@/server/http/api-error";
import {
  buildMediaUploadRetryUserRateLimitKey,
  guardMediaUploadRetryUserRateLimit,
  MEDIA_UPLOAD_RETRY_USER_RATE_LIMIT_KEY_PREFIX,
} from "./upload-retry-rate-limit";

const NOW_MS = new Date("2027-01-01T00:00:00.000Z").getTime();

function fakeDb(rows: Array<{ count: number; lastRequest: bigint }>) {
  const queryRaw = vi.fn();
  for (const row of rows) queryRaw.mockResolvedValueOnce([row]);
  const db = { $queryRaw: queryRaw } as unknown as PrismaClient;
  return { db, queryRaw };
}

function rowAt(count: number, lastRequestMs = NOW_MS) {
  return { count, lastRequest: BigInt(lastRequestMs) };
}

describe("media upload retry user rate limit", () => {
  it("uses the provisional 20/hour/user retry bucket and namespaced key", () => {
    expect(AUTH_RATE_LIMITS.mediaUploadRetryByUser).toEqual({
      windowSeconds: 60 * 60,
      max: 20,
    });
    expect(MEDIA_UPLOAD_RETRY_USER_RATE_LIMIT_KEY_PREFIX).toBe("upload-retry-user:");
    expect(buildMediaUploadRetryUserRateLimitKey("user-1")).toBe("upload-retry-user:user-1");
  });

  it("allows retries below the hourly cap", async () => {
    const { db, queryRaw } = fakeDb([rowAt(20)]);
    await expect(
      guardMediaUploadRetryUserRateLimit(db, "user-1", new Date(NOW_MS)),
    ).resolves.toBeUndefined();
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("throws 429 with Retry-After seconds when the retry cap is exceeded", async () => {
    const oldest = new Date(NOW_MS - 10 * 60 * 1000);
    const { db } = fakeDb([rowAt(21, oldest.getTime())]);
    let error: unknown;
    try {
      await guardMediaUploadRetryUserRateLimit(db, "user-1", new Date(NOW_MS));
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
      retryAfterSeconds: 50 * 60,
    });
  });
});
