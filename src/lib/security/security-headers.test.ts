import { describe, expect, it } from "vitest";
import {
  buildContentSecurityPolicy,
  buildReportOnlyContentSecurityPolicy,
  buildSecurityHeaders,
  normalizeCspImageHosts,
  parseCspImageHostsEnv,
} from "./security-headers";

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
    expect(csp).toContain("img-src 'self' data: blob:");
    expect(csp).not.toContain("img-src 'self' data: blob: https:");
    expect(csp).toContain("media-src 'self' blob:");
    expect(csp).not.toContain("media-src 'self' blob: https:");
    expect(csp).toContain(
      "connect-src 'self' wss://family-memory-realtime-dev.example.workers.dev",
    );
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("report-uri /api/security/csp-report");
    expect(csp).not.toContain("upgrade-insecure-requests");
    const withAppUrl = buildContentSecurityPolicy({
      isDev: false,
      isHttps: false,
      appUrl: "https://app.example",
    });
    expect(withAppUrl).toContain("report-to csp-endpoint");
    const headersWithReporting = buildSecurityHeaders({
      isDev: false,
      isHttps: false,
      appUrl: "https://app.example",
    });
    expect(headersWithReporting).toContainEqual({
      key: "Reporting-Endpoints",
      value: 'csp-endpoint="https://app.example/api/security/csp-report"',
    });
  });

  it("adds dev websocket/eval relaxations and https-only hardening when configured", () => {
    const devCsp = buildContentSecurityPolicy({
      isDev: true,
      isHttps: false,
      realtimeWorkerUrl: "not-a-url",
    });
    expect(devCsp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
    expect(devCsp).toContain("connect-src 'self' ws: wss:");
    expect(devCsp).toContain("img-src 'self' data: blob:");
    expect(devCsp).not.toContain("http:");
    expect(devCsp).not.toContain("report-uri");
    expect(devCsp).not.toContain("report-to");
    const devHeaders = buildSecurityHeaders({
      isDev: true,
      isHttps: false,
      appUrl: "http://localhost:3000",
    });
    expect(devHeaders.some((header) => header.key === "Reporting-Endpoints")).toBe(false);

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

  it("uses nonce + strict-dynamic in production instead of unsafe-inline scripts", () => {
    const csp = buildContentSecurityPolicy({
      isDev: false,
      isHttps: false,
      nonce: "abc123",
      realtimeWorkerUrl: "https://worker.example",
    });
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toContain("'unsafe-eval'");
    const scriptDirective =
      csp.split(";").find((part) => part.trim().startsWith("script-src")) ?? "";
    expect(scriptDirective).not.toContain("'unsafe-inline'");
    const devCsp = buildContentSecurityPolicy({
      isDev: true,
      isHttps: false,
      nonce: "abc123",
    });
    expect(devCsp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval' 'nonce-abc123'");
  });

  it("allows the configured R2 upload origin in connect-src and rejects unsafe values", () => {
    const csp = buildContentSecurityPolicy({
      isDev: false,
      isHttps: true,
      realtimeWorkerUrl: "https://worker.example",
      r2AccountId: "abc123def456",
    });
    expect(csp).toContain(
      "connect-src 'self' wss://worker.example https://abc123def456.r2.cloudflarestorage.com",
    );
    expect(csp).toContain(
      "img-src 'self' data: blob: https://abc123def456.r2.cloudflarestorage.com",
    );
    expect(csp).toContain("media-src 'self' blob: https://abc123def456.r2.cloudflarestorage.com");
    const devCsp = buildContentSecurityPolicy({
      isDev: true,
      isHttps: false,
      r2AccountId: "abc123def456",
    });
    expect(devCsp).toContain(
      "connect-src 'self' ws: wss: https://abc123def456.r2.cloudflarestorage.com",
    );
    expect(devCsp).toContain(
      "img-src 'self' data: blob: https://abc123def456.r2.cloudflarestorage.com",
    );
    const rejected = buildContentSecurityPolicy({
      isDev: false,
      isHttps: false,
      r2AccountId: "bad;script-src *",
    });
    expect(rejected).not.toContain("r2.cloudflarestorage.com");
    const missing = buildContentSecurityPolicy({
      isDev: false,
      isHttps: false,
      r2AccountId: "",
    });
    expect(missing).not.toContain("r2.cloudflarestorage.com");
  });

  it("allows only explicit https image hosts in img-src and rejects unsafe values", () => {
    const csp = buildContentSecurityPolicy({
      isDev: false,
      isHttps: true,
      r2AccountId: "abc123def456",
      imageHosts: [
        "https://images.example.com",
        "https://images.example.com/",
        "https://CDN.Example.org:8443",
      ],
    });
    expect(csp).toContain(
      "img-src 'self' data: blob: https://abc123def456.r2.cloudflarestorage.com https://images.example.com https://cdn.example.org:8443",
    );
    const imgDirective =
      csp
        .split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith("img-src ")) ?? "";
    expect(imgDirective.split(" ")).not.toContain("https:");
    const rejected = buildContentSecurityPolicy({
      isDev: false,
      isHttps: false,
      imageHosts: [
        "http://insecure.example",
        "https://images.example.com/path",
        "https://user:pass@images.example.com",
        "https://images.example.com?x=1",
        "https://images.example.com; script-src *",
        "https://*.example.com",
        "",
        "not-a-url",
      ],
    });
    expect(rejected).toContain("img-src 'self' data: blob:;");
  });

  it("parses CSP_IMAGE_HOSTS as a comma-separated https origin list", () => {
    expect(normalizeCspImageHosts([" https://a.example ", "https://a.example", "bad"])).toEqual([
      "https://a.example",
    ]);
    expect(
      parseCspImageHostsEnv("https://a.example, https://b.example/, http://bad.example"),
    ).toEqual(["https://a.example", "https://b.example"]);
    expect(parseCspImageHostsEnv(undefined)).toEqual([]);
  });

  it("builds a report-only companion policy without inline styles and with reporting", () => {
    const options = {
      isDev: false,
      isHttps: true,
      realtimeWorkerUrl: "https://worker.example",
      r2AccountId: "abc123def456",
      imageHosts: ["https://images.example.com"],
      appUrl: "https://app.example",
      nonce: "nonce-1",
    };
    const enforced = buildContentSecurityPolicy(options);
    const reportOnly = buildReportOnlyContentSecurityPolicy(options);
    expect(enforced).toContain("style-src 'self' 'unsafe-inline'");
    expect(reportOnly).toContain("style-src 'self';");
    expect(reportOnly).not.toContain("style-src 'self' 'unsafe-inline'");
    expect(reportOnly).toContain("script-src 'self' 'nonce-nonce-1' 'strict-dynamic'");
    expect(reportOnly).toContain(
      "img-src 'self' data: blob: https://abc123def456.r2.cloudflarestorage.com https://images.example.com",
    );
    expect(reportOnly).toContain(
      "media-src 'self' blob: https://abc123def456.r2.cloudflarestorage.com",
    );
    expect(reportOnly).toContain(
      "connect-src 'self' wss://worker.example https://abc123def456.r2.cloudflarestorage.com",
    );
    expect(reportOnly).toContain("report-uri /api/security/csp-report");
    expect(reportOnly).toContain("report-to csp-endpoint");
    expect(reportOnly).toContain("upgrade-insecure-requests");
    const devReportOnly = buildReportOnlyContentSecurityPolicy({
      isDev: true,
      isHttps: false,
    });
    expect(devReportOnly).toContain("style-src 'self';");
    expect(devReportOnly).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
    expect(devReportOnly).not.toContain("report-uri");
  });

  it("can omit CSP when a proxy sets the per-request header", () => {
    const headers = buildSecurityHeaders({
      isDev: false,
      isHttps: false,
      includeContentSecurityPolicy: false,
    });
    expect(headers.some((header) => header.key === "Content-Security-Policy")).toBe(false);
    expect(headers.some((header) => header.key === "X-Content-Type-Options")).toBe(true);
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
