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
