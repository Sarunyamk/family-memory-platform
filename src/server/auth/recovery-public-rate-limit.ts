import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { getPrisma } from "@/server/db/prisma";
import { rateLimitedError } from "@/server/http/api-errors";
import { getRequestIp } from "@/server/http/request-ip";
import { consumeFixedWindowRateLimit } from "@/server/rate-limit/consume-fixed-window";

export const RECOVERY_PUBLIC_RATE_LIMIT_KEY_PREFIX = "recovery-public:";

/**
 * Shared per-IP limited public recovery bucket. The IP only throttles abuse;
 * attempts per recovery token are enforced separately (5 wrong codes).
 */
export async function guardRecoveryPublicRateLimit(
  request: Request,
  db: PrismaClient = getPrisma(),
): Promise<void> {
  const key = `${RECOVERY_PUBLIC_RATE_LIMIT_KEY_PREFIX}${getRequestIp(request)}`;
  const rule = AUTH_RATE_LIMITS.recoveryPublicByIp;
  const result = await consumeFixedWindowRateLimit(db, {
    key,
    windowSeconds: rule.windowSeconds,
    max: rule.max,
  });
  if (!result.allowed) throw rateLimitedError(result.retryAfterSeconds);
}
