import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const appRoot = path.join(repoRoot, "src/app");

function listPageFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listPageFiles(fullPath);
    return entry.name === "page.tsx" ? [fullPath] : [];
  });
}

function routeTemplateForFile(file: string): string {
  const relative = path.relative(appRoot, file).replaceAll("\\", "/");
  const withoutPage = relative.replace(/\/?page\.tsx$/, "");
  return withoutPage.length === 0 ? "/" : `/${withoutPage}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

describe("page access-log coverage", () => {
  it("wraps every App Router page with its route template", () => {
    const pageFiles = listPageFiles(appRoot);
    expect(pageFiles.length).toBeGreaterThanOrEqual(30);
    const missing: string[] = [];
    for (const file of pageFiles) {
      const relative = path.relative(repoRoot, file).replaceAll("\\", "/");
      const route = routeTemplateForFile(file);
      const source = fs.readFileSync(file, "utf8");
      const wrappedPattern = new RegExp(
        `export default withPageAccessLog\\(\\s*"${escapeRegExp(route)}",`,
      );
      if (!wrappedPattern.test(source)) {
        missing.push(`${relative} -> ${route}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("keeps the page wrapper wired to structured logging and control-flow classification", () => {
    const source = fs.readFileSync(
      path.join(repoRoot, "src/server/observability/page-access-log.ts"),
      "utf8",
    );
    expect(source).toContain('logServerInfo("page.request"');
    expect(source).toContain('logServerError("page.unhandled_error"');
    expect(source).toContain("runWithAccessLogContext");
    expect(source).toContain("NEXT_REDIRECT");
    expect(source).toContain("NEXT_HTTP_ERROR_FALLBACK");
    expect(source).not.toMatch(/\bconsole\s*\./);
  });
});
