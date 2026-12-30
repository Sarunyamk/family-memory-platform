import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { MEDIA_UPLOAD_POLICY } from "@/domain/constants/media";
import { ApiError } from "@/server/http/api-error";
import {
  assertUploadConcurrencyAvailable,
  assertUploadInitiateRateLimit,
  assertUploadLimitsAvailable,
  calculateUploadInitiateRetryAfterSeconds,
  UPLOAD_LIMIT_LOCK_KEY_PREFIX,
} from "./media-upload-limits";

const NOW = new Date("2026-12-31T00:00:00.000Z");

function fakeDb(uploadRows: Array<{ createdAt: Date }>, activeCount: number) {
  const findMany = vi.fn().mockResolvedValue(uploadRows);
  const count = vi.fn().mockResolvedValue(activeCount);
  const db = {
    mediaUpload: { findMany, count },
  } as unknown as PrismaClient;
  return { db, findMany, count };
}

describe("media upload limits", () => {
  it("defines the 20/hour + concurrent 3 provisional upload policy", () => {
    expect(MEDIA_UPLOAD_POLICY.maxAuthorizationsPerHourPerUser).toBe(20);
    expect(MEDIA_UPLOAD_POLICY.authorizationWindowSeconds).toBe(60 * 60);
    expect(MEDIA_UPLOAD_POLICY.maxConcurrentUploadsPerUser).toBe(3);
    expect(MEDIA_UPLOAD_POLICY.concurrencyRetryAfterSeconds).toBe(30);
    expect(UPLOAD_LIMIT_LOCK_KEY_PREFIX).toBe("media-upload-limits:");
  });

  it("computes Retry-After until the oldest upload leaves the hour window", () => {
    const oldest = new Date(NOW.getTime() - 10 * 60 * 1000);
    expect(calculateUploadInitiateRetryAfterSeconds(oldest, NOW)).toBe(50 * 60);
    expect(
      calculateUploadInitiateRetryAfterSeconds(new Date(NOW.getTime() - 60 * 60 * 1000), NOW),
    ).toBe(1);
  });

  it("allows uploads under both limits and queries recent upload rows + active count", async () => {
    const { db, findMany, count } = fakeDb([{ createdAt: NOW }], 2);
    await expect(assertUploadLimitsAvailable(db, "user-1", NOW)).resolves.toBeUndefined();
    expect(findMany).toHaveBeenCalledWith({
      where: {
        uploaderId: "user-1",
        createdAt: { gt: new Date(NOW.getTime() - 60 * 60 * 1000) },
      },
      orderBy: { createdAt: "asc" },
      take: 20,
      select: { createdAt: true },
    });
    expect(count).toHaveBeenCalledWith({
      where: {
        uploaderId: "user-1",
        expiresAt: { gt: NOW },
        OR: [
          { status: "processing" },
          { status: "uploading", updatedAt: { gt: new Date(NOW.getTime() - 300 * 1000) } },
        ],
      },
    });
  });

  it("throws 429 with the hourly retry window when 20 uploads already exist", async () => {
    const oldest = new Date(NOW.getTime() - 10 * 60 * 1000);
    const rows = Array.from({ length: 20 }, () => ({ createdAt: NOW }));
    rows[0] = { createdAt: oldest };
    const { db, count } = fakeDb(rows, 0);
    let error: unknown;
    try {
      await assertUploadInitiateRateLimit(db, "user-1", NOW);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 429, code: "RATE_LIMITED", retryAfterSeconds: 3000 });
    expect(count).not.toHaveBeenCalled();
  });

  it("throws 429 with the 30s retry hint at 3 active uploads", async () => {
    const { db, findMany } = fakeDb([], 3);
    await expect(assertUploadConcurrencyAvailable(db, "user-1", NOW)).rejects.toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
      retryAfterSeconds: 30,
    });
    expect(findMany).not.toHaveBeenCalled();
  });
});
