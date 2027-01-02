import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { rateLimitedError } from "@/server/http/api-errors";
import { consumeFixedWindowRateLimit } from "./consume-fixed-window";

export const EXPORT_CREATE_USER_RATE_LIMIT_KEY_PREFIX = "export-create-user:";

export function buildExportCreateUserRateLimitKey(userId: string): string {
  return `${EXPORT_CREATE_USER_RATE_LIMIT_KEY_PREFIX}${userId}`;
}

/**
 * Export-create bucket (10/hour/user, provisional v1 candidate) shared by user
 * self-service and family export creation. Runs after session + mutation bucket
 * and before body parsing/idempotency; the one-active-job slot stays in the
 * export service.
 */
export async function guardExportCreateUserRateLimit(
  db: PrismaClient,
  userId: string,
  now?: Date,
): Promise<void> {
  const rule = AUTH_RATE_LIMITS.exportCreateByUser;
  const result = await consumeFixedWindowRateLimit(db, {
    key: buildExportCreateUserRateLimitKey(userId),
    windowSeconds: rule.windowSeconds,
    max: rule.max,
    now,
  });
  if (!result.allowed) throw rateLimitedError(result.retryAfterSeconds);
}
