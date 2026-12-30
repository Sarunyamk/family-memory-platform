import { describe, expect, it } from "vitest";
import {
  buildReportingEndpointsHeader,
  CSP_REPORT_GROUP,
  CSP_REPORT_MAX_BYTES,
  CSP_REPORT_MAX_ITEMS,
  isCspReportContentType,
  resolveCspReportEndpointUrl,
  summarizeCspReports,
} from "./csp-report";

const legacyBody = JSON.stringify({
  "csp-report": {
    "effective-directive": "script-src-elem",
    "violated-directive": "script-src-elem 'self' 'nonce-abc'",
    "blocked-uri": "https://evil.example/app.js?sig=secret",
    "document-uri": "http://localhost:3000/families/f/boards?token=secret",
    "script-sample": "alert('secret')",
    disposition: "enforce",
  },
});

describe("CSP report payload parsing", () => {
  it("resolves the absolute reporting endpoint and header for valid app URLs", () => {
    expect(resolveCspReportEndpointUrl("https://app.example/some/path")).toBe(
      "https://app.example/api/security/csp-report",
    );
    expect(resolveCspReportEndpointUrl("http://localhost:3000")).toBe(
      "http://localhost:3000/api/security/csp-report",
    );
    expect(resolveCspReportEndpointUrl("javascript:alert(1)")).toBeNull();
    expect(resolveCspReportEndpointUrl("not-a-url")).toBeNull();
    expect(resolveCspReportEndpointUrl(undefined)).toBeNull();
    expect(buildReportingEndpointsHeader("https://app.example")).toBe(
      `${CSP_REPORT_GROUP}="https://app.example/api/security/csp-report"`,
    );
    expect(buildReportingEndpointsHeader("not-a-url")).toBeNull();
  });

  it("recognizes only the two supported report content types", () => {
    expect(isCspReportContentType("application/csp-report; charset=utf-8")).toBe("legacy");
    expect(isCspReportContentType("application/reports+json")).toBe("reporting");
    expect(isCspReportContentType("application/json")).toBeNull();
    expect(isCspReportContentType(null)).toBeNull();
  });

  it("summarizes legacy csp-report payloads with bounded fields", () => {
    expect(summarizeCspReports("application/csp-report", legacyBody)).toEqual([
      {
        directive: "script-src-elem",
        blockedUri: "https://evil.example/app.js?sig=secret",
        documentUri: "http://localhost:3000/families/f/boards?token=secret",
      },
    ]);
    expect(summarizeCspReports("application/csp-report", legacyBody)[0]).not.toHaveProperty(
      "scriptSample",
    );
  });

  it("summarizes Reporting API csp-violation entries and skips other reports", () => {
    const body = JSON.stringify([
      {
        type: "csp-violation",
        body: {
          effectiveDirective: "img-src",
          blockedURL: "https://cdn.example/x.png?sig=1",
          documentURL: "http://localhost:3000/x",
        },
      },
      { type: "deprecation", body: { id: "x" } },
      { type: "csp-violation", body: { effectiveDirective: "" } },
    ]);
    expect(summarizeCspReports("application/reports+json", body)).toEqual([
      {
        directive: "img-src",
        blockedUri: "https://cdn.example/x.png?sig=1",
        documentUri: "http://localhost:3000/x",
      },
    ]);
  });

  it("rejects invalid, wrong-type, empty, oversized, and excess payloads safely", () => {
    expect(summarizeCspReports("application/json", legacyBody)).toEqual([]);
    expect(summarizeCspReports("application/csp-report", "")).toEqual([]);
    expect(summarizeCspReports("application/csp-report", "{not-json")).toEqual([]);
    expect(
      summarizeCspReports("application/csp-report", " ".repeat(CSP_REPORT_MAX_BYTES + 1)),
    ).toEqual([]);
    const many = Array.from({ length: CSP_REPORT_MAX_ITEMS + 5 }, () => ({
      type: "csp-violation",
      body: { effectiveDirective: "style-src", blockedURL: "inline", documentURL: "http://x" },
    }));
    expect(summarizeCspReports("application/reports+json", JSON.stringify(many))).toHaveLength(
      CSP_REPORT_MAX_ITEMS,
    );
  });
});
