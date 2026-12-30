import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { MEDIA_UPLOAD_POLICY } from "@/domain/constants/media";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { rateLimitedError } from "@/server/http/api-errors";

export const UPLOAD_LIMIT_LOCK_KEY_PREFIX = "media-upload-limits:";

type UploadLimitDb = Pick<PrismaClient, "mediaUpload">;

export function calculateUploadInitiateRetryAfterSeconds(oldest: Date, now: Date): number {
  const windowMs = MEDIA_UPLOAD_POLICY.authorizationWindowSeconds * 1000;
  return Math.max(1, Math.ceil((oldest.getTime() + windowMs - now.getTime()) / 1000));
}

/**
 * 20 new upload initiations per rolling hour/per user, counted from the
 * retained media_upload rows (no short-retention auth_rate_limit pruning).
 */
export async function assertUploadInitiateRateLimit(
  db: UploadLimitDb | Prisma.TransactionClient,
  userId: string,
  now: Date = new Date(),
): Promise<void> {
  const windowCutoff = new Date(
    now.getTime() - MEDIA_UPLOAD_POLICY.authorizationWindowSeconds * 1000,
  );
  const recentUploads = await db.mediaUpload.findMany({
    where: { uploaderId: userId, createdAt: { gt: windowCutoff } },
    orderBy: { createdAt: "asc" },
    take: MEDIA_UPLOAD_POLICY.maxAuthorizationsPerHourPerUser,
    select: { createdAt: true },
  });
  if (recentUploads.length >= MEDIA_UPLOAD_POLICY.maxAuthorizationsPerHourPerUser) {
    const oldest = recentUploads[0]?.createdAt ?? now;
    throw rateLimitedError(calculateUploadInitiateRetryAfterSeconds(oldest, now));
  }
}

/**
 * At most 3 in-flight uploads per user: uploading rows whose presigned URL
 * window is still live (or processing rows that have not expired yet).
 */
export async function assertUploadConcurrencyAvailable(
  db: UploadLimitDb | Prisma.TransactionClient,
  userId: string,
  now: Date = new Date(),
): Promise<void> {
  const activeCutoff = new Date(now.getTime() - MEDIA_UPLOAD_POLICY.uploadUrlTtlSeconds * 1000);
  const activeCount = await db.mediaUpload.count({
    where: {
      uploaderId: userId,
      expiresAt: { gt: now },
      OR: [{ status: "processing" }, { status: "uploading", updatedAt: { gt: activeCutoff } }],
    },
  });
  if (activeCount >= MEDIA_UPLOAD_POLICY.maxConcurrentUploadsPerUser) {
    throw rateLimitedError(MEDIA_UPLOAD_POLICY.concurrencyRetryAfterSeconds);
  }
}

export async function assertUploadLimitsAvailable(
  db: UploadLimitDb | Prisma.TransactionClient,
  userId: string,
  now: Date = new Date(),
): Promise<void> {
  await assertUploadInitiateRateLimit(db, userId, now);
  await assertUploadConcurrencyAvailable(db, userId, now);
}

export async function lockUploadLimitsForUser(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<void> {
  await acquireTransactionAdvisoryLock(tx, `${UPLOAD_LIMIT_LOCK_KEY_PREFIX}${userId}`);
}
