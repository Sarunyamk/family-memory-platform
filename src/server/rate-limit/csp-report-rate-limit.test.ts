import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_RATE_LIMITS } from "@/domain/constants/auth";
import {
  consumeCspReportRateLimit,
  CSP_REPORT_RATE_LIMIT_KEY_PREFIX,
} from "./csp-report-rate-limit";

const NOW = new Date("2026-12-31T00:00:00.000Z");

function fakeDb(count: number) {
  const queryRaw = vi.fn().mockResolvedValue([{ count, lastRequest: BigInt(NOW.getTime()) }]);
  return { db: { $queryRaw: queryRaw } as unknown as PrismaClient, queryRaw };
}

describe("CSP report rate limit", () => {
  it("uses a 120/minute per-IP bucket keyed from x-forwarded-for", async () => {
    expect(AUTH_RATE_LIMITS.cspReportByIp).toEqual({ windowSeconds: 60, max: 120 });
    expect(CSP_REPORT_RATE_LIMIT_KEY_PREFIX).toBe("csp-report:");
    const { db, queryRaw } = fakeDb(1);
    const request = new Request("http://localhost/api/security/csp-report", {
      method: "POST",
      headers: { "x-forwarded-for": "203.0.113.5, 10.0.0.1" },
    });
    await expect(consumeCspReportRateLimit(request, db, NOW)).resolves.toBe(true);
    const values = (queryRaw.mock.calls[0] as unknown[]).slice(1);
    expect(values).toContain("csp-report:203.0.113.5");
  });

  it("returns false above the per-IP cap", async () => {
    const { db } = fakeDb(121);
    const request = new Request("http://localhost/api/security/csp-report", {
      method: "POST",
      headers: { "x-forwarded-for": "203.0.113.5" },
    });
    await expect(consumeCspReportRateLimit(request, db, NOW)).resolves.toBe(false);
  });
});
