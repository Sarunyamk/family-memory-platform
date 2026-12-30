import { afterEach, describe, expect, it } from "vitest";
import { resetServerEnvCacheForTests } from "@/server/env";
import { guardMutationOrigin } from "./guard-mutation-origin";

const TOKEN = "a".repeat(43);
const originalEnv = {
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
};

function setTestEnv(): void {
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
  process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
  process.env.BETTER_AUTH_SECRET = "test-secret-0123456789-abcdef0123456789";
  resetServerEnvCacheForTests();
}

function mutationRequest(headers: Record<string, string>): Request {
  return new Request("http://localhost:3000/api/families/f1/boards", {
    method: "POST",
    headers,
  });
}

afterEach(() => {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  resetServerEnvCacheForTests();
});

describe("guardMutationOrigin CSRF hardening", () => {
  it("rejects untrusted origins before checking the CSRF token", async () => {
    setTestEnv();
    const response = guardMutationOrigin(
      mutationRequest({ origin: "http://evil.example" }),
      "req-origin",
    );
    expect(response?.status).toBe(403);
    await expect(response?.json()).resolves.toMatchObject({
      ok: false,
      error: { code: "INVALID_ORIGIN" },
    });
  });

  it("rejects trusted origins without a matching double-submit CSRF token", async () => {
    setTestEnv();

    const missing = guardMutationOrigin(
      mutationRequest({ origin: "http://localhost:3000" }),
      "req-missing",
    );
    expect(missing?.status).toBe(403);
    await expect(missing?.json()).resolves.toMatchObject({
      ok: false,
      error: { code: "INVALID_CSRF_TOKEN", message: "คำขอไม่ผ่านการตรวจสอบความปลอดภัย" },
    });

    const mismatch = guardMutationOrigin(
      mutationRequest({
        origin: "http://localhost:3000",
        cookie: `or_csrf=${TOKEN}`,
        "x-csrf-token": "b".repeat(43),
      }),
      "req-mismatch",
    );
    expect(mismatch?.status).toBe(403);
    await expect(mismatch?.json()).resolves.toMatchObject({
      ok: false,
      error: { code: "INVALID_CSRF_TOKEN" },
    });
  });

  it("allows trusted origin + matching CSRF cookie/header", () => {
    setTestEnv();

    const allowed = guardMutationOrigin(
      mutationRequest({
        origin: "http://localhost:3000",
        cookie: `or_session=abc; or_csrf=${TOKEN}`,
        "x-csrf-token": TOKEN,
      }),
      "req-allowed",
    );
    expect(allowed).toBeNull();
  });
});
