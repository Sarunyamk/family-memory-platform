import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const serverRoot = path.join(repoRoot, "src/server");
const loggerRelative = "src/server/observability/server-logger.ts";

function listTsFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listTsFiles(fullPath);
    return entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts") ? [fullPath] : [];
  });
}

describe("server logging coverage", () => {
  it("routes every server log through the structured redacting logger", () => {
    const offenders: string[] = [];
    for (const file of listTsFiles(serverRoot)) {
      const relative = path.relative(repoRoot, file).replaceAll("\\", "/");
      if (relative === loggerRelative) continue;
      const source = fs.readFileSync(file, "utf8");
      if (/\bconsole\s*\./.test(source)) offenders.push(relative);
    }
    expect(offenders).toEqual([]);
  });

  it("logs unknown API errors as redacted structured errors without leaking details", () => {
    const source = fs.readFileSync(path.join(repoRoot, "src/server/http/run-api-route.ts"), "utf8");
    expect(source).toContain("logServerError");
    expect(source).toContain("api.unhandled_error");
    expect(source).not.toContain("console.");
  });
});
