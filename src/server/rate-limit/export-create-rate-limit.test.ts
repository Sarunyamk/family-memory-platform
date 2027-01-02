import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { ApiError } from "@/server/http/api-error";
import {
  buildExportCreateUserRateLimitKey,
  EXPORT_CREATE_USER_RATE_LIMIT_KEY_PREFIX,
  guardExportCreateUserRateLimit,
} from "./export-create-rate-limit";

const NOW_MS = new Date("2027-01-02T00:00:00.000Z").getTime();

function fakeDb(row: { count: number; lastRequest: bigint }) {
  const queryRaw = vi.fn().mockResolvedValueOnce([row]);
  const db = { $queryRaw: queryRaw } as unknown as PrismaClient;
  return { db, queryRaw };
}

function rowAt(count: number, lastRequestMs = NOW_MS) {
  return { count, lastRequest: BigInt(lastRequestMs) };
}

describe("export create user rate limit", () => {
  it("uses the provisional 10/hour/user export bucket and namespaced key", () => {
    expect(AUTH_RATE_LIMITS.exportCreateByUser).toEqual({
      windowSeconds: 60 * 60,
      max: 10,
    });
    expect(EXPORT_CREATE_USER_RATE_LIMIT_KEY_PREFIX).toBe("export-create-user:");
    expect(buildExportCreateUserRateLimitKey("user-1")).toBe("export-create-user:user-1");
  });

  it("allows creates at the hourly cap boundary", async () => {
    const { db, queryRaw } = fakeDb(rowAt(10));
    await expect(guardExportCreateUserRateLimit(db, "user-1", new Date(NOW_MS))).resolves.toBe(
      undefined,
    );
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("throws 429 with Retry-After seconds when the export cap is exceeded", async () => {
    const oldest = new Date(NOW_MS - 10 * 60 * 1000);
    const { db } = fakeDb(rowAt(11, oldest.getTime()));
    let error: unknown;
    try {
      await guardExportCreateUserRateLimit(db, "user-1", new Date(NOW_MS));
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
