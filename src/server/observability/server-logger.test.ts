import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildServerLogEntry,
  logServerError,
  logServerInfo,
  logServerWarn,
  redactLogContext,
} from "./server-logger";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("structured server logger", () => {
  it("removes secret-bearing keys recursively while preserving safe metadata", () => {
    expect(
      redactLogContext({
        boardId: "b-1",
        eventType: "object_updated",
        reason: "saved",
        counts: { boardsChecked: 2, published: 3 },
        passphrase: "secret",
        password: "secret",
        token: "tok",
        tokenHash: "hash",
        activationCode: "123456",
        recoveryCode: "code",
        cookie: "or_session=abc",
        sessionId: "sid",
        authorization: "Bearer abc",
        csrf: "token",
        nested: { signedUrl: "https://r2.example/obj?sig=1", keep: true },
      }),
    ).toEqual({
      boardId: "b-1",
      eventType: "object_updated",
      reason: "saved",
      counts: { boardsChecked: 2, published: 3 },
      nested: { keep: true },
    });
  });

  it("sanitizes strings, errors, circular data, and deep structures", () => {
    const circular: Record<string, unknown> = { boardId: "b-1" };
    circular.self = circular;
    const long = "x".repeat(600);
    const redacted = redactLogContext({
      url: "https://signed.example/path?sig=secret&token=1",
      header: "Bearer abc.def",
      error: Object.assign(new Error("password=leak"), { code: "E_FAIL" }),
      circular,
      long,
      date: new Date("2026-12-31T00:00:00.000Z"),
      big: 12n,
    });
    expect(redacted.url).toBe("https://signed.example/path?[REDACTED]");
    expect(redacted.header).toBe("[REDACTED]");
    expect(redacted.error).toEqual({ name: "Error", code: "E_FAIL" });
    expect(JSON.stringify(redacted)).not.toContain("password=leak");
    expect(redacted.circular).toEqual({ boardId: "b-1", self: "[CIRCULAR]" });
    expect(String(redacted.long)).toHaveLength(501);
    expect(redacted.date).toBe("2026-12-31T00:00:00.000Z");
    expect(redacted.big).toBe("12");

    const deep = { a: { a: { a: { a: { a: { a: { a: { a: 1 } } } } } } } };
    expect(JSON.stringify(redactLogContext(deep))).toContain("[TRUNCATED]");
  });

  it("formats JSON entries with fixed fields that context cannot override", () => {
    const entry = JSON.parse(
      buildServerLogEntry({
        level: "error",
        event: "realtime.revoke_failed",
        context: { boardId: "b-1", level: "info", event: "spoof", timestamp: "x", token: "drop" },
        timestamp: "2026-12-31T00:00:00.000Z",
      }),
    );
    expect(entry).toEqual({
      boardId: "b-1",
      timestamp: "2026-12-31T00:00:00.000Z",
      level: "error",
      event: "realtime.revoke_failed",
    });
  });

  it("writes info/warn/error entries through the matching console channel", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    logServerInfo("test.info", { count: 1 });
    logServerWarn("test.warn", { reason: "slow" });
    logServerError("test.error", { boardId: "b-1", secret: "drop" });

    expect(info).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledTimes(1);
    const errorEntry = JSON.parse(String(error.mock.calls[0]?.[0]));
    expect(errorEntry).toMatchObject({ level: "error", event: "test.error", boardId: "b-1" });
    expect(errorEntry.secret).toBeUndefined();
    expect(errorEntry.timestamp).toEqual(expect.any(String));
  });
});
