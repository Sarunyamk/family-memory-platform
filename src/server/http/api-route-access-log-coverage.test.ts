import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const apiRoot = path.join(repoRoot, "src/app/api");

const EXEMPTIONS = new Map([
  ["health/route.ts", "Health probe intentionally excluded from access logging"],
  [
    "security/csp-report/route.ts",
    "Browser CSP reports log violations directly via redacted logger",
  ],
]);

function listRouteFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listRouteFiles(fullPath);
    return entry.name === "route.ts" ? [fullPath] : [];
  });
}

describe("API access-log coverage", () => {
  it("wires request-aware runApiRoute on every non-exempt API route", () => {
    const routeFiles = listRouteFiles(apiRoot);
    expect(routeFiles.length).toBeGreaterThan(90);
    const missing: string[] = [];
    for (const file of routeFiles) {
      const relative = path.relative(apiRoot, file).replaceAll("\\", "/");
      if (EXEMPTIONS.has(relative)) continue;
      const source = fs.readFileSync(file, "utf8");
      if (!source.includes("runApiRoute(request, requestId")) missing.push(relative);
    }
    expect(missing).toEqual([]);
    expect(EXEMPTIONS.size).toBe(2);
  });

  it("wires the auth catch-all through runApiRoute with the shared requestId", () => {
    const source = fs.readFileSync(path.join(apiRoot, "auth/[...all]/route.ts"), "utf8");
    expect(source).toContain("runApiRoute(request, requestId");
    expect(source).toContain("handleAuthRequest(request, requestId)");
  });

  it("keeps runApiRoute signature request-aware and logs access + redacted errors", () => {
    const source = fs.readFileSync(path.join(repoRoot, "src/server/http/run-api-route.ts"), "utf8");
    expect(source).toMatch(/runApiRoute\(\s*request: Request,\s*requestId: string/);
    expect(source).toContain("logApiAccess");
    expect(source).toContain('logServerError("api.unhandled_error"');
  });
});
