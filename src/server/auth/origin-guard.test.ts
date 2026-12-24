import { describe, expect, it } from "vitest";
import {
  invalidOriginResponse,
  isAllowedAuthOrigin,
  publicSignUpDisabledResponse,
} from "./origin-guard";

describe("auth origin guard", () => {
  const allowed = ["http://localhost:3000"];

  it("allows safe methods without an origin", () => {
    expect(
      isAllowedAuthOrigin({ method: "GET", origin: null, referer: null, allowedOrigins: allowed }),
    ).toBe(true);
    expect(
      isAllowedAuthOrigin({
        method: "OPTIONS",
        origin: null,
        referer: null,
        allowedOrigins: allowed,
      }),
    ).toBe(true);
  });

  it("allows exact allowed origins and referer fallback, rejects others", () => {
    expect(
      isAllowedAuthOrigin({
        method: "POST",
        origin: "http://localhost:3000",
        referer: null,
        allowedOrigins: allowed,
      }),
    ).toBe(true);
    expect(
      isAllowedAuthOrigin({
        method: "POST",
        origin: null,
        referer: "http://localhost:3000/login",
        allowedOrigins: allowed,
      }),
    ).toBe(true);
    expect(
      isAllowedAuthOrigin({
        method: "POST",
        origin: "http://evil.example",
        referer: null,
        allowedOrigins: allowed,
      }),
    ).toBe(false);
    expect(
      isAllowedAuthOrigin({
        method: "POST",
        origin: null,
        referer: null,
        allowedOrigins: allowed,
      }),
    ).toBe(false);
  });

  it("returns generic JSON error envelopes with requestId", async () => {
    const invalid = invalidOriginResponse("req-1");
    expect(invalid.status).toBe(403);
    await expect(invalid.json()).resolves.toEqual({
      ok: false,
      error: { code: "INVALID_ORIGIN", message: "Origin ไม่ถูกต้อง" },
      requestId: "req-1",
    });

    const disabled = publicSignUpDisabledResponse("req-2");
    expect(disabled.status).toBe(404);
    await expect(disabled.json()).resolves.toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "ไม่พบรายการ" },
      requestId: "req-2",
    });
  });
});
