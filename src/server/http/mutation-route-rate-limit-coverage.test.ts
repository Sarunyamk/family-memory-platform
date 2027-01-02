import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const apiRoot = path.join(repoRoot, "src/app/api");

const MUTATION_EXPORT_PATTERN = /export\s+(?:async\s+function|const)\s+(POST|PUT|PATCH|DELETE)\b/;

const ALLOWED_EXEMPTIONS = new Map([
  [
    "internal/realtime/outbox/flush/route.ts",
    "Bearer-authenticated internal maintenance endpoint; no user session",
  ],
  [
    "internal/exports/cleanup/route.ts",
    "Bearer-authenticated internal export cleanup endpoint; no user session",
  ],
  [
    "auth/[...all]/route.ts",
    "Better Auth auth endpoints enforce their own DB rate limits in handleAuthRequest",
  ],
  [
    "auth/invitations/inspect/route.ts",
    "Public invite inspect is guarded by guardInvitePublicRateLimit (per-IP 30/15m)",
  ],
  [
    "auth/invitations/redeem/route.ts",
    "Public invite redeem is guarded by guardInvitePublicRateLimit (per-IP 30/15m)",
  ],
  [
    "auth/recovery/redeem/route.ts",
    "Public recovery redeem is guarded by guardRecoveryPublicRateLimit (per-IP 30/15m) + per-token 5 attempts",
  ],
  [
    "auth/recovery-codes/redeem/route.ts",
    "Public user recovery-code redeem is guarded by guardUserRecoveryCodesPublicRateLimit (per-IP 30/15m)",
  ],
  [
    "security/csp-report/route.ts",
    "Browser CSP reports have no user session; consumeCspReportRateLimit caps per IP",
  ],
]);

function listRouteFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listRouteFiles(fullPath);
    return entry.name === "route.ts" ? [fullPath] : [];
  });
}

describe("mutation route per-user rate-limit coverage", () => {
  it("requires session resolution (which enforces the 120/min/user bucket) on protected mutations", () => {
    const routeFiles = listRouteFiles(apiRoot);
    const unguarded: string[] = [];
    let checked = 0;
    for (const file of routeFiles) {
      const source = fs.readFileSync(file, "utf8");
      if (!MUTATION_EXPORT_PATTERN.test(source)) continue;
      const relative = path.relative(apiRoot, file).replaceAll("\\", "/");
      if (ALLOWED_EXEMPTIONS.has(relative)) continue;
      checked += 1;
      if (!/\brequire(?:Current|Fresh)UserSession\s*\(/.test(source)) unguarded.push(relative);
    }
    expect(checked).toBeGreaterThan(50);
    expect(unguarded).toEqual([]);
  });

  it("wires the mutation bucket into requireCurrentUserSession", () => {
    const sessionSource = fs.readFileSync(
      path.join(repoRoot, "src/server/auth/current-session.ts"),
      "utf8",
    );
    expect(sessionSource).toContain("guardMutationUserRateLimit");
    expect(sessionSource).toMatch(
      /guardMutationUserRateLimit\s*\(\s*request\s*,\s*db\s*,\s*current\.user\.id\s*\)/,
    );
    expect(ALLOWED_EXEMPTIONS.size).toBe(8);
  });

  it("keeps the public user recovery-codes exemption wired to its dedicated rate-limit bucket", () => {
    const routeSource = fs.readFileSync(
      path.join(repoRoot, "src/app/api/auth/recovery-codes/redeem/route.ts"),
      "utf8",
    );
    expect(routeSource).toContain("guardUserRecoveryCodesPublicRateLimit");
    expect(routeSource).toContain("readJsonBody");
  });

  it("keeps the public recovery exemption wired to its dedicated rate-limit bucket", () => {
    const routeSource = fs.readFileSync(
      path.join(repoRoot, "src/app/api/auth/recovery/redeem/route.ts"),
      "utf8",
    );
    expect(routeSource).toContain("guardRecoveryPublicRateLimit");
    expect(routeSource).toContain("readJsonBody");
  });

  it("keeps the CSP report exemption wired to the dedicated IP limiter and body cap", () => {
    const routeSource = fs.readFileSync(
      path.join(repoRoot, "src/app/api/security/csp-report/route.ts"),
      "utf8",
    );
    expect(routeSource).toContain("consumeCspReportRateLimit");
    expect(routeSource).toContain("readLimitedTextBody");
    expect(routeSource).toContain("CSP_REPORT_MAX_BYTES");
  });

  it("wires the dedicated export-create bucket into user and family export create routes", () => {
    const meRoute = fs.readFileSync(path.join(repoRoot, "src/app/api/me/exports/route.ts"), "utf8");
    const familyRoute = fs.readFileSync(
      path.join(repoRoot, "src/app/api/families/[familyId]/exports/route.ts"),
      "utf8",
    );
    for (const source of [meRoute, familyRoute]) {
      expect(source).toContain("guardExportCreateUserRateLimit");
      expect(source).toMatch(/guardExportCreateUserRateLimit\s*\(\s*db\s*,\s*actor\.id\s*\)/);
    }
  });

  it("wires the dedicated upload retry bucket into the media upload retry route", () => {
    const retryPath = path.join(
      repoRoot,
      "src/app/api/families/[familyId]/media-uploads/[uploadId]/retry/route.ts",
    );
    const retrySource = fs.readFileSync(retryPath, "utf8");
    expect(retrySource).toContain("guardMediaUploadRetryUserRateLimit");
    expect(retrySource).toMatch(
      /guardMediaUploadRetryUserRateLimit\s*\(\s*db\s*,\s*actor\.id\s*\)/,
    );
  });

  it("substitutes the dedicated read-like media access bucket for the media access route", () => {
    const mediaAccessPath = path.join(
      repoRoot,
      "src/app/api/families/[familyId]/media/[mediaId]/access/route.ts",
    );
    const mediaAccessSource = fs.readFileSync(mediaAccessPath, "utf8");
    expect(mediaAccessSource).toContain("skipMutationRateLimit: true");
    expect(mediaAccessSource).toMatch(/guardMediaAccessUserRateLimit\s*\(/);

    const skipUsers: string[] = [];
    for (const file of listRouteFiles(apiRoot)) {
      const source = fs.readFileSync(file, "utf8");
      if (!MUTATION_EXPORT_PATTERN.test(source)) continue;
      if (source.includes("skipMutationRateLimit")) {
        skipUsers.push(path.relative(apiRoot, file).replaceAll("\\", "/"));
      }
    }
    expect(skipUsers).toEqual(["families/[familyId]/media/[mediaId]/access/route.ts"]);
  });
});
