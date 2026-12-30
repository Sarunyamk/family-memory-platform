import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import { getRequestIp } from "@/server/http/request-ip";
import { consumeFixedWindowRateLimit } from "./consume-fixed-window";

export const CSP_REPORT_RATE_LIMIT_KEY_PREFIX = "csp-report:";

/** Per-IP cap for browser CSP report submissions; over-limit reports are dropped. */
export async function consumeCspReportRateLimit(
  request: Request,
  db: PrismaClient,
  now?: Date,
): Promise<boolean> {
  const rule = AUTH_RATE_LIMITS.cspReportByIp;
  const result = await consumeFixedWindowRateLimit(db, {
    key: `${CSP_REPORT_RATE_LIMIT_KEY_PREFIX}${getRequestIp(request)}`,
    windowSeconds: rule.windowSeconds,
    max: rule.max,
    now,
  });
  return result.allowed;
}
