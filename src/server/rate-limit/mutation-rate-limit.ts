import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { isSafeAuthMethod } from "@/server/auth/origin-guard";
import { rateLimitedError } from "@/server/http/api-errors";
import { consumeFixedWindowRateLimit } from "./consume-fixed-window";

export const MUTATION_USER_RATE_LIMIT_KEY_PREFIX = "mutation-user:";

export function buildMutationUserRateLimitKey(userId: string): string {
  return `${MUTATION_USER_RATE_LIMIT_KEY_PREFIX}${userId}`;
}

/**
 * Authenticated mutation bucket (120 requests/minute/user) backed by the shared
 * auth_rate_limit table. Safe GET/HEAD/OPTIONS requests pass through untouched.
 */
export async function guardMutationUserRateLimit(
  request: Pick<Request, "method">,
  db: PrismaClient,
  userId: string,
  now?: Date,
): Promise<void> {
  if (isSafeAuthMethod(request.method)) return;

  const rule = AUTH_RATE_LIMITS.mutationByUser;
  const result = await consumeFixedWindowRateLimit(db, {
    key: buildMutationUserRateLimitKey(userId),
    windowSeconds: rule.windowSeconds,
    max: rule.max,
    now,
  });
  if (!result.allowed) throw rateLimitedError(result.retryAfterSeconds);
}
