import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { rateLimitedError } from "@/server/http/api-errors";
import { consumeFixedWindowRateLimit } from "./consume-fixed-window";

export const MEDIA_UPLOAD_RETRY_USER_RATE_LIMIT_KEY_PREFIX = "upload-retry-user:";

export function buildMediaUploadRetryUserRateLimitKey(userId: string): string {
  return `${MEDIA_UPLOAD_RETRY_USER_RATE_LIMIT_KEY_PREFIX}${userId}`;
}

/**
 * Retry-specific upload bucket (20/hour/user, provisional v1 candidate) on
 * top of upload retry's existing concurrency and K1 idempotency protections.
 */
export async function guardMediaUploadRetryUserRateLimit(
  db: PrismaClient,
  userId: string,
  now?: Date,
): Promise<void> {
  const rule = AUTH_RATE_LIMITS.mediaUploadRetryByUser;
  const result = await consumeFixedWindowRateLimit(db, {
    key: buildMediaUploadRetryUserRateLimitKey(userId),
    windowSeconds: rule.windowSeconds,
    max: rule.max,
    now,
  });
  if (!result.allowed) throw rateLimitedError(result.retryAfterSeconds);
}
