import { describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { peekFixedWindowRateLimit } from "./consume-fixed-window";

const NOW = new Date("2026-12-31T00:00:00.000Z");
const NOW_MS = NOW.getTime();
const WINDOW_SECONDS = 15 * 60;
const MAX = 5;

function dbWithRow(row: { count: number; lastRequest: bigint } | null): PrismaClient {
  return {
    rateLimit: {
      findUnique: async () => row,
    },
  } as unknown as PrismaClient;
}

function peek(row: { count: number; lastRequest: bigint } | null) {
  return peekFixedWindowRateLimit(dbWithRow(row), {
    key: "login-account:test",
    windowSeconds: WINDOW_SECONDS,
    max: MAX,
    now: NOW,
  });
}

describe("peekFixedWindowRateLimit", () => {
  it("returns unlimited when the row is absent or expired", async () => {
    await expect(peek(null)).resolves.toEqual({
      limited: false,
      count: 0,
      retryAfterSeconds: 0,
    });
    await expect(
      peek({ count: MAX, lastRequest: BigInt(NOW_MS - WINDOW_SECONDS * 1000) }),
    ).resolves.toEqual({ limited: false, count: 0, retryAfterSeconds: 0 });
  });

  it("reports below-threshold failures without blocking", async () => {
    await expect(peek({ count: MAX - 1, lastRequest: BigInt(NOW_MS - 1000) })).resolves.toEqual({
      limited: false,
      count: MAX - 1,
      retryAfterSeconds: 0,
    });
  });

  it("blocks at max and computes Retry-After until the window ends", async () => {
    await expect(peek({ count: MAX, lastRequest: BigInt(NOW_MS - 1000) })).resolves.toEqual({
      limited: true,
      count: MAX,
      retryAfterSeconds: WINDOW_SECONDS - 1,
    });
  });
});
