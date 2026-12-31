import { afterEach, describe, expect, it, vi } from "vitest";
import { classifyAccessOutcome, logApiAccess, normalizeAccessLogRoute } from "./access-log";
import { runWithAccessLogContext, setAccessLogActorId } from "./access-log-context";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("API access log", () => {
  it("strips queries and collapses UUID path segments", () => {
    const url = new URL(
      "http://localhost:3000/api/families/7546f770-6c31-458f-bda0-46fa41285fe2/boards/11d121a6-cc62-428f-a910-3a639703da39?token=secret",
    );
    expect(normalizeAccessLogRoute(url)).toBe("/api/families/:id/boards/:id");
  });

  it("redacts Better Auth reset-password path tokens", () => {
    const url = new URL(
      "http://localhost:3000/api/auth/reset-password/secret-token-123?callbackURL=/login",
    );
    expect(normalizeAccessLogRoute(url)).toBe("/api/auth/reset-password/:token");
    const other = new URL("http://localhost:3000/api/auth/sign-in/username");
    expect(normalizeAccessLogRoute(other)).toBe("/api/auth/sign-in/username");
  });

  it("classifies status codes into stable outcome labels", () => {
    expect(classifyAccessOutcome(200)).toBe("success");
    expect(classifyAccessOutcome(204)).toBe("success");
    expect(classifyAccessOutcome(302)).toBe("redirect");
    expect(classifyAccessOutcome(403)).toBe("client_error");
    expect(classifyAccessOutcome(500)).toBe("server_error");
  });

  it("writes a structured api.request entry without query strings or headers", () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const request = new Request(
      "http://localhost:3000/api/families/7546f770-6c31-458f-bda0-46fa41285fe2/boards?token=secret",
      {
        method: "POST",
        headers: { cookie: "or_session=secret", authorization: "Bearer secret" },
      },
    );
    logApiAccess({
      request,
      requestId: "req-1",
      status: 201,
      startedAtMs: 1000,
      nowMs: 1042,
    });
    expect(infoSpy).toHaveBeenCalledTimes(1);
    const raw = String(infoSpy.mock.calls[0]?.[0]);
    expect(raw).not.toContain("secret");
    const entry = JSON.parse(raw);
    expect(entry).toMatchObject({
      level: "info",
      event: "api.request",
      requestId: "req-1",
      method: "POST",
      route: "/api/families/:id/boards",
      status: 201,
      outcome: "success",
      durationMs: 42,
    });
    expect(entry.timestamp).toEqual(expect.any(String));
    expect(entry.actorId).toBeUndefined();
  });

  it("includes actorId only inside an access-log context", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const request = new Request("http://localhost:3000/api/me", { method: "GET" });
    logApiAccess({ request, requestId: "req-anon", status: 200, startedAtMs: 1000, nowMs: 1001 });
    await runWithAccessLogContext(async () => {
      setAccessLogActorId("actor-123");
      logApiAccess({
        request,
        requestId: "req-actor",
        status: 200,
        startedAtMs: 1000,
        nowMs: 1002,
      });
    });
    expect(infoSpy).toHaveBeenCalledTimes(2);
    const anonymous = JSON.parse(String(infoSpy.mock.calls[0]?.[0]));
    const authenticated = JSON.parse(String(infoSpy.mock.calls[1]?.[0]));
    expect(anonymous.actorId).toBeUndefined();
    expect(authenticated).toMatchObject({
      requestId: "req-actor",
      actorId: "actor-123",
      route: "/api/me",
      status: 200,
    });
  });
});
