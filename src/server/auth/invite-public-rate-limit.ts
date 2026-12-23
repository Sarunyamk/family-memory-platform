import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { getPrisma } from "@/server/db/prisma";
import { rateLimitedError } from "@/server/http/api-errors";
import { getRequestIp } from "@/server/http/request-ip";
import { consumeFixedWindowRateLimit } from "@/server/rate-limit/consume-fixed-window";

export const INVITE_PUBLIC_RATE_LIMIT_KEY_PREFIX = "invite-public:";

/**
 * Shared per-IP limited public invite bucket (inspect + redeem combined).
 * The IP only throttles abuse; attempts per invitation are enforced separately.
 */
export async function guardInvitePublicRateLimit(
  request: Request,
  db: PrismaClient = getPrisma(),
): Promise<void> {
  const key = `${INVITE_PUBLIC_RATE_LIMIT_KEY_PREFIX}${getRequestIp(request)}`;
  const rule = AUTH_RATE_LIMITS.invitePublicByIp;
  const result = await consumeFixedWindowRateLimit(db, {
    key,
    windowSeconds: rule.windowSeconds,
    max: rule.max,
  });
  if (!result.allowed) throw rateLimitedError(result.retryAfterSeconds);
}
