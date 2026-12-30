import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api-error";
import { runApiRoute } from "./run-api-route";

afterEach(() => {
  vi.restoreAllMocks();
});

function testRequest(): Request {
  return new Request(
    "http://localhost:3000/api/test/7546f770-6c31-458f-bda0-46fa41285fe2?token=secret",
  );
}

describe("runApiRoute", () => {
  it("maps known ApiError instances and records an access log without console.error", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const response = await runApiRoute(testRequest(), "req-known", async () => {
      throw new ApiError({ status: 409, code: "STATE_CONFLICT", message: "conflict" });
    });
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: { code: "STATE_CONFLICT", message: "conflict" },
      requestId: "req-known",
    });
    expect(errorSpy).not.toHaveBeenCalled();
    expect(JSON.parse(String(infoSpy.mock.calls[0]?.[0]))).toMatchObject({
      event: "api.request",
      method: "GET",
      route: "/api/test/:id",
      status: 409,
      outcome: "client_error",
    });
  });

  it("logs unknown errors as redacted structured JSON, returns the generic 500, and logs access", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const response = await runApiRoute(testRequest(), "req-unknown", async () => {
      throw new Error("database failed secret=abc123");
    });
    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง" },
      requestId: "req-unknown",
    });
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const raw = String(errorSpy.mock.calls[0]?.[0]);
    expect(raw).not.toContain("database failed");
    expect(raw).not.toContain("secret=abc123");
    const entry = JSON.parse(raw);
    expect(entry).toMatchObject({
      level: "error",
      event: "api.unhandled_error",
      requestId: "req-unknown",
      errorType: "Error",
    });
    expect(JSON.parse(String(infoSpy.mock.calls[0]?.[0]))).toMatchObject({
      event: "api.request",
      status: 500,
      outcome: "server_error",
    });
  });

  it("records successful responses with requestId and duration", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const response = await runApiRoute(testRequest(), "req-ok", async () =>
      Response.json({ ok: true }),
    );
    expect(response.status).toBe(200);
    const entry = JSON.parse(String(infoSpy.mock.calls[0]?.[0]));
    expect(entry).toMatchObject({
      event: "api.request",
      requestId: "req-ok",
      method: "GET",
      route: "/api/test/:id",
      status: 200,
      outcome: "success",
    });
    expect(typeof entry.durationMs).toBe("number");
  });
});
