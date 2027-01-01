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
    "Bearer-authenticated internal maintenance endpoint; no cookie/session auth",
  ],
  [
    "internal/exports/cleanup/route.ts",
    "Bearer-authenticated internal export cleanup endpoint; no cookie/session auth",
  ],
  [
    "auth/[...all]/route.ts",
    "handleAuthRequest enforces origin + CSRF before delegating to Better Auth",
  ],
  [
    "security/csp-report/route.ts",
    "Browser CSP reports carry no CSRF token/session; body capped, per-IP limited, redacted logging only",
  ],
]);

function listRouteFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listRouteFiles(fullPath);
    return entry.name === "route.ts" ? [fullPath] : [];
  });
}

describe("mutation route CSRF coverage", () => {
  it("guards every custom mutation route with origin + CSRF validation", () => {
    const routeFiles = listRouteFiles(apiRoot);
    expect(routeFiles.length).toBeGreaterThan(50);

    const unguarded: string[] = [];
    for (const file of routeFiles) {
      const source = fs.readFileSync(file, "utf8");
      if (!MUTATION_EXPORT_PATTERN.test(source)) continue;
      const relative = path.relative(apiRoot, file).replaceAll("\\", "/");
      if (ALLOWED_EXEMPTIONS.has(relative)) continue;
      if (!/\bguardMutationOrigin\s*\(/.test(source)) unguarded.push(relative);
    }
    expect(unguarded).toEqual([]);
  });

  it("keeps the auth boundary exemption wired to CSRF validation", () => {
    const handlerSource = fs.readFileSync(
      path.join(repoRoot, "src/server/auth/handler.ts"),
      "utf8",
    );
    expect(handlerSource).toContain("isAllowedCsrfRequest");
    expect(handlerSource).toContain("invalidCsrfResponse");

    const exemption = ALLOWED_EXEMPTIONS.get("auth/[...all]/route.ts");
    expect(exemption).toContain("origin + CSRF");
  });
});
