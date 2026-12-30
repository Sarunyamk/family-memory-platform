import { createHmac } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import {
  consumeFixedWindowRateLimit,
  peekFixedWindowRateLimit,
  type FixedWindowRateLimitStatus,
} from "@/server/rate-limit/consume-fixed-window";

export const LOGIN_ACCOUNT_RATE_LIMIT_KEY_PREFIX = "login-account:";

export type LoginAccountRateLimitParams = {
  username: string;
  secret: string;
  now?: Date;
};

/**
 * Account-scoped login lockout key: HMAC-SHA256 of the attempted username so
 * raw usernames are never stored in auth_rate_limit keys.
 */
export function buildLoginAccountRateLimitKey(username: string, secret: string): string {
  const digest = createHmac("sha256", secret).update(username, "utf8").digest("base64url");
  return `${LOGIN_ACCOUNT_RATE_LIMIT_KEY_PREFIX}${digest}`;
}

export async function checkLoginAccountRateLimit(
  db: PrismaClient,
  params: LoginAccountRateLimitParams,
): Promise<FixedWindowRateLimitStatus> {
  const rule = AUTH_RATE_LIMITS.loginByAccount;
  return peekFixedWindowRateLimit(db, {
    key: buildLoginAccountRateLimitKey(params.username, params.secret),
    windowSeconds: rule.windowSeconds,
    max: rule.max,
    now: params.now,
  });
}

/** Counts one failed credential attempt; 5 failures within 15m lock the account. */
export async function recordLoginAccountFailure(
  db: PrismaClient,
  params: LoginAccountRateLimitParams,
): Promise<FixedWindowRateLimitStatus> {
  const rule = AUTH_RATE_LIMITS.loginByAccount;
  const result = await consumeFixedWindowRateLimit(db, {
    key: buildLoginAccountRateLimitKey(params.username, params.secret),
    windowSeconds: rule.windowSeconds,
    max: rule.max,
    now: params.now,
  });
  return {
    limited: result.count >= rule.max,
    count: result.count,
    retryAfterSeconds: result.retryAfterSeconds,
  };
}

/** Successful sign-in clears prior failed attempts for that account. */
export async function clearLoginAccountFailures(
  db: PrismaClient,
  params: LoginAccountRateLimitParams,
): Promise<void> {
  await db.rateLimit.deleteMany({
    where: { key: buildLoginAccountRateLimitKey(params.username, params.secret) },
  });
}
