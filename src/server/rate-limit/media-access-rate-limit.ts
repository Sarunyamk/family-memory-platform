import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { rateLimitedError } from "@/server/http/api-errors";
import { consumeFixedWindowRateLimit } from "./consume-fixed-window";

export const MEDIA_ACCESS_USER_RATE_LIMIT_KEY_PREFIX = "media-access-user:";
export const MEDIA_ACCESS_BURST_USER_RATE_LIMIT_KEY_PREFIX = "media-access-burst-user:";

/**
 * Read-like signed media URL bucket: 300/min/user plus a 30/10s burst cap.
 * These requests use POST only to carry the variant, so they must not consume
 * the generic 120/min/user mutation bucket.
 */
export async function guardMediaAccessUserRateLimit(
  db: PrismaClient,
  userId: string,
  now?: Date,
): Promise<void> {
  const primary = AUTH_RATE_LIMITS.mediaAccessByUser;
  const primaryResult = await consumeFixedWindowRateLimit(db, {
    key: `${MEDIA_ACCESS_USER_RATE_LIMIT_KEY_PREFIX}${userId}`,
    windowSeconds: primary.windowSeconds,
    max: primary.max,
    now,
  });
  if (!primaryResult.allowed) throw rateLimitedError(primaryResult.retryAfterSeconds);

  const burst = AUTH_RATE_LIMITS.mediaAccessBurstByUser;
  const burstResult = await consumeFixedWindowRateLimit(db, {
    key: `${MEDIA_ACCESS_BURST_USER_RATE_LIMIT_KEY_PREFIX}${userId}`,
    windowSeconds: burst.windowSeconds,
    max: burst.max,
    now,
  });
  if (!burstResult.allowed) throw rateLimitedError(burstResult.retryAfterSeconds);
}
