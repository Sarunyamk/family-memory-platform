import type { PrismaClient } from "@/generated/prisma/client";

export type FixedWindowRateLimitResult = {
  allowed: boolean;
  count: number;
  retryAfterSeconds: number;
};

export type FixedWindowRateLimitInput = {
  key: string;
  windowSeconds: number;
  max: number;
  now?: Date;
};

export type FixedWindowRateLimitStatus = {
  limited: boolean;
  count: number;
  retryAfterSeconds: number;
};

type RateLimitRow = {
  count: number;
  lastRequest: bigint | number | string;
};

/**
 * Atomic fixed-window counter backed by the shared auth_rate_limit table.
 * The window slides from the last allowed request (consistent with Better
 * Auth's database rate limiter); rejected requests do not move the anchor.
 */
export async function consumeFixedWindowRateLimit(
  db: PrismaClient,
  input: FixedWindowRateLimitInput,
): Promise<FixedWindowRateLimitResult> {
  const nowMs = (input.now ?? new Date()).getTime();
  const windowMs = input.windowSeconds * 1000;
  const windowStartMs = nowMs - windowMs;

  const rows = await db.$queryRaw<RateLimitRow[]>`
    INSERT INTO "auth_rate_limit" ("id", "key", "count", "lastRequest")
    VALUES (gen_random_uuid(), ${input.key}, 1, ${nowMs}::bigint)
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "auth_rate_limit"."lastRequest" <= ${windowStartMs}::bigint THEN 1
        ELSE "auth_rate_limit"."count" + 1
      END,
      "lastRequest" = CASE
        WHEN "auth_rate_limit"."lastRequest" <= ${windowStartMs}::bigint THEN ${nowMs}::bigint
        WHEN "auth_rate_limit"."count" < ${input.max} THEN ${nowMs}::bigint
        ELSE "auth_rate_limit"."lastRequest"
      END
    RETURNING "count", "lastRequest"
  `;

  const row = rows[0];
  if (!row) throw new Error("Rate limit update returned no row");
  const count = Number(row.count);
  const lastRequestMs = Number(row.lastRequest);
  const retryAfterSeconds = Math.max(1, Math.ceil((lastRequestMs + windowMs - nowMs) / 1000));

  return {
    allowed: count <= input.max,
    count,
    retryAfterSeconds,
  };
}

/**
 * Read-only status check for windows whose counter is incremented only on
 * failures (for example account login lockout). Rejected attempts do not move
 * the window; expired rows are treated as absent.
 */
export async function peekFixedWindowRateLimit(
  db: PrismaClient,
  input: FixedWindowRateLimitInput,
): Promise<FixedWindowRateLimitStatus> {
  const row = await db.rateLimit.findUnique({
    where: { key: input.key },
    select: { count: true, lastRequest: true },
  });
  if (!row) return { limited: false, count: 0, retryAfterSeconds: 0 };

  const nowMs = (input.now ?? new Date()).getTime();
  const windowMs = input.windowSeconds * 1000;
  const lastRequestMs = Number(row.lastRequest);
  if (lastRequestMs + windowMs <= nowMs) {
    return { limited: false, count: 0, retryAfterSeconds: 0 };
  }

  const limited = row.count >= input.max;
  return {
    limited,
    count: row.count,
    retryAfterSeconds: limited
      ? Math.max(1, Math.ceil((lastRequestMs + windowMs - nowMs) / 1000))
      : 0,
  };
}
