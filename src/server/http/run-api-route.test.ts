import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api-error";
import { runApiRoute } from "./run-api-route";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("runApiRoute", () => {
  it("maps known ApiError instances without logging", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = await runApiRoute("req-known", async () => {
      throw new ApiError({ status: 409, code: "STATE_CONFLICT", message: "conflict" });
    });
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: { code: "STATE_CONFLICT", message: "conflict" },
      requestId: "req-known",
    });
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("logs unknown errors as redacted structured JSON and returns the generic 500", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = await runApiRoute("req-unknown", async () => {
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
  });
});
