import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const runtimeRoots = [path.join(appRoot, "components"), path.join(appRoot, "features")].filter(
  (root) => fs.existsSync(root),
);

function collectRuntimeFiles(directory: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectRuntimeFiles(fullPath));
    } else if (/\.(tsx|ts)$/.test(entry.name) && !entry.name.includes(".test.")) {
      files.push(fullPath);
    }
  }
  return files;
}

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(appRoot, relativePath), "utf8");
}

describe("M5.1 motion token adoption", () => {
  it("keeps legacy duration/spring tokens out of runtime components", () => {
    const offenders: string[] = [];
    for (const root of runtimeRoots) {
      for (const file of collectRuntimeFiles(root)) {
        const source = fs.readFileSync(file, "utf8");
        if (/\bMOTION_DURATIONS\b|\bMOTION_SPRINGS\b/.test(source)) {
          offenders.push(path.relative(appRoot, file));
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("adopts motion levels and moods across shared motion and feature surfaces", () => {
    const expectations: ReadonlyArray<[string, readonly string[]]> = [
      [
        "components/motion/page-transition.tsx",
        ["MOTION_MOODS.neutral.seconds", "MOTION_MOODS.neutral.ease"],
      ],
      [
        "components/motion/scroll-reveal.tsx",
        ["MOTION_LEVELS.signature.seconds", "MOTION_EASING.out"],
      ],
      [
        "components/motion/verified-notice.tsx",
        ["MOTION_MOODS.playful.seconds", "MOTION_MOODS.playful.ease"],
      ],
      [
        "components/brand/branching-roots-logo.tsx",
        [
          "MOTION_LEVELS.signature.seconds",
          "MOTION_LEVELS.micro.seconds",
          "MOTION_MOODS.playful.seconds",
        ],
      ],
      [
        "components/app-shell/nav-active-indicator.tsx",
        ["MOTION_MOODS.calm.seconds", "MOTION_MOODS.calm.ease"],
      ],
      [
        "features/members/components/member-profile-book-experience.tsx",
        [
          "MOTION_MOODS.calm.seconds",
          "MOTION_MOODS.neutral.seconds",
          "MOTION_LEVELS.signature.seconds",
        ],
      ],
      [
        "features/tree/hooks/use-tree-card-motion.ts",
        [
          "MOTION_MOODS.playful.seconds",
          "MOTION_MOODS.neutral.seconds",
          "MOTION_MOODS.calm.seconds",
        ],
      ],
      ["features/tree/components/tree-view-switch.tsx", ["MOTION_MOODS.calm.seconds"]],
      ["features/tree/components/tree-canvas.tsx", ["MOTION_MOODS.neutral.seconds"]],
      ["features/tree/components/tree-member-detail.tsx", ["MOTION_MOODS.neutral.seconds"]],
      ["features/tree/components/tree-search-results.tsx", ["MOTION_MOODS.neutral.seconds"]],
      ["features/tree/components/tree-workspace.tsx", ["MOTION_MOODS.neutral.seconds"]],
    ];
    for (const [relativePath, expectedTokens] of expectations) {
      const source = readSource(relativePath);
      for (const token of expectedTokens) {
        expect(source, `${relativePath} should use ${token}`).toContain(token);
      }
    }
  });
});
