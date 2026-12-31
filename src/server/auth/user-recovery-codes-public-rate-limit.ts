import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { getPrisma } from "@/server/db/prisma";
import { rateLimitedError } from "@/server/http/api-errors";
import { getRequestIp } from "@/server/http/request-ip";
import { consumeFixedWindowRateLimit } from "@/server/rate-limit/consume-fixed-window";

export const USER_RECOVERY_CODES_PUBLIC_RATE_LIMIT_KEY_PREFIX = "recovery-codes-public:";

/**
 * Shared per-IP limited public bucket for user-held recovery code redemption.
 * Codes carry 128 bits of entropy; the IP bucket throttles abuse without
 * locking out a victim account.
 */
export async function guardUserRecoveryCodesPublicRateLimit(
  request: Request,
  db: PrismaClient = getPrisma(),
): Promise<void> {
  const key = `${USER_RECOVERY_CODES_PUBLIC_RATE_LIMIT_KEY_PREFIX}${getRequestIp(request)}`;
  const rule = AUTH_RATE_LIMITS.recoveryCodesPublicByIp;
  const result = await consumeFixedWindowRateLimit(db, {
    key,
    windowSeconds: rule.windowSeconds,
    max: rule.max,
  });
  if (!result.allowed) throw rateLimitedError(result.retryAfterSeconds);
}
