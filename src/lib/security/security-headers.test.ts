import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy, buildSecurityHeaders } from "./security-headers";

describe("security headers", () => {
  it("builds production CSP with the realtime websocket origin and image allowlist", () => {
    const csp = buildContentSecurityPolicy({
      isDev: false,
      isHttps: false,
      realtimeWorkerUrl: "https://family-memory-realtime-dev.example.workers.dev",
    });
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).toContain("img-src 'self' data: blob: https:");
    expect(csp).toContain(
      "connect-src 'self' wss://family-memory-realtime-dev.example.workers.dev",
    );
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });

  it("adds dev websocket/eval relaxations and https-only hardening when configured", () => {
    const devCsp = buildContentSecurityPolicy({
      isDev: true,
      isHttps: false,
      realtimeWorkerUrl: "not-a-url",
    });
    expect(devCsp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
    expect(devCsp).toContain("connect-src 'self' ws: wss:");
    expect(devCsp).toContain("img-src 'self' data: blob: https: http:");

    const httpsCsp = buildContentSecurityPolicy({
      isDev: false,
      isHttps: true,
      realtimeWorkerUrl: "http://localhost:8787",
    });
    expect(httpsCsp).toContain("connect-src 'self' ws://localhost:8787");
    expect(httpsCsp).toContain("upgrade-insecure-requests");
    const httpsHeaders = buildSecurityHeaders({
      isDev: false,
      isHttps: true,
      realtimeWorkerUrl: "https://worker.example",
    });
    expect(httpsHeaders).toContainEqual({
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    });
  });

  it("emits baseline browser hardening headers and omits HSTS on plain local http", () => {
    const headers = buildSecurityHeaders({
      isDev: false,
      isHttps: false,
      realtimeWorkerUrl: "https://worker.example",
    });
    const byKey = Object.fromEntries(headers.map((header) => [header.key, header.value]));
    expect(byKey["X-Content-Type-Options"]).toBe("nosniff");
    expect(byKey["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(byKey["X-Frame-Options"]).toBe("DENY");
    expect(byKey["Permissions-Policy"]).toContain("camera=()");
    expect(byKey["Cross-Origin-Opener-Policy"]).toBe("same-origin");
    expect(byKey["Cross-Origin-Resource-Policy"]).toBe("same-origin");
    expect(byKey["Origin-Agent-Cluster"]).toBe("?1");
    expect(byKey["Strict-Transport-Security"]).toBeUndefined();
    expect(byKey["Content-Security-Policy"]).toContain("connect-src 'self' wss://worker.example");
  });
});
