import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const css = fs.readFileSync(new URL("./globals.css", import.meta.url), "utf8");

function readThemeTokens(): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const match of css.matchAll(/--or-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    const name = match[1];
    const value = match[2];
    if (name && value) tokens.set(name, value);
  }
  return tokens;
}

function relativeLuminance(hex: string): number {
  const normalized = hex.replace("#", "");
  const channels = [0, 2, 4].map((offset) => {
    const value = Number.parseInt(normalized.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [r = 0, g = 0, b = 0] = channels;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(foreground: string, background: string): number {
  const light = Math.max(relativeLuminance(foreground), relativeLuminance(background));
  const dark = Math.min(relativeLuminance(foreground), relativeLuminance(background));
  return (light + 0.05) / (dark + 0.05);
}

const CONTRAST_PAIRS: ReadonlyArray<{
  foreground: string;
  background: string;
  minimum: number;
}> = [
  { foreground: "ink", background: "paper", minimum: 4.5 },
  { foreground: "ink", background: "surface", minimum: 4.5 },
  { foreground: "ink-2", background: "paper", minimum: 4.5 },
  { foreground: "ink-2", background: "surface", minimum: 4.5 },
  { foreground: "muted", background: "paper", minimum: 4.5 },
  { foreground: "muted", background: "surface", minimum: 4.5 },
  { foreground: "on-primary", background: "primary", minimum: 4.5 },
  { foreground: "on-accent", background: "accent", minimum: 4.5 },
  { foreground: "on-danger", background: "danger", minimum: 4.5 },
  { foreground: "primary", background: "surface", minimum: 4.5 },
  { foreground: "primary", background: "primary-soft", minimum: 4.5 },
  { foreground: "accent", background: "accent-soft", minimum: 4.5 },
  { foreground: "success", background: "success-soft", minimum: 4.5 },
  { foreground: "warning", background: "warning-soft", minimum: 4.5 },
  { foreground: "danger", background: "danger-soft", minimum: 4.5 },
  { foreground: "ink", background: "gold-pale", minimum: 4.5 },
  { foreground: "gold", background: "paper", minimum: 4.5 },
  { foreground: "gold", background: "surface", minimum: 4.5 },
  { foreground: "input-border", background: "surface", minimum: 4.5 },
  { foreground: "focus", background: "paper", minimum: 3 },
  { foreground: "focus", background: "surface", minimum: 3 },
];

function collectSourceFiles(directory: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (/\.(tsx|ts)$/.test(entry.name) && !entry.name.endsWith(".test.ts")) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("Modern Heritage 2.0 design tokens", () => {
  it("keeps required text, status, and focus token pairs at WCAG AA contrast", () => {
    const tokens = readThemeTokens();
    expect(tokens.size).toBeGreaterThanOrEqual(25);
    for (const pair of CONTRAST_PAIRS) {
      const foreground = tokens.get(pair.foreground);
      const background = tokens.get(pair.background);
      expect(foreground, `missing --or-${pair.foreground}`).toBeDefined();
      expect(background, `missing --or-${pair.background}`).toBeDefined();
      const ratio = contrastRatio(foreground ?? "#000000", background ?? "#ffffff");
      expect(
        ratio,
        `${pair.foreground} on ${pair.background} was ${ratio.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(pair.minimum);
    }
  });

  it("keeps raw hex colors out of app pages and shared components", () => {
    const appRoot = path.dirname(fileURLToPath(import.meta.url));
    const componentRoot = path.resolve(appRoot, "..", "components");
    const featureRoot = path.resolve(appRoot, "..", "features");
    const offenders: string[] = [];
    for (const file of [
      ...collectSourceFiles(appRoot),
      ...collectSourceFiles(componentRoot),
      ...collectSourceFiles(featureRoot),
    ]) {
      const source = fs.readFileSync(file, "utf8");
      if (/#[0-9a-fA-F]{3,8}\b/.test(source)) offenders.push(path.relative(appRoot, file));
    }
    expect(offenders).toEqual([]);
  });

  it("keeps React Flow edge SVGs free of global max-width constraints", () => {
    const baseRule = css.match(/(?:^|\n)\s*img[^{]*\{[^}]*\}/);
    expect(baseRule?.[0] ?? "").not.toMatch(/\bsvg\b/);
    expect(css).toMatch(
      /\.our-tree-flow \.react-flow__edges > svg\s*\{[^}]*max-width:\s*none[^}]*overflow:\s*visible/s,
    );
  });

  it("composes separate components instead of branching component UI with if/switch", () => {
    const appRoot = path.dirname(fileURLToPath(import.meta.url));
    const roots = [
      appRoot,
      path.resolve(appRoot, "..", "components"),
      path.resolve(appRoot, "..", "features"),
    ];
    const offenders: string[] = [];
    for (const root of roots) {
      for (const file of collectSourceFiles(root).filter((entry) => entry.endsWith(".tsx"))) {
        const source = fs.readFileSync(file, "utf8");
        if (/\bif\s*\(|\bswitch\s*\(/.test(source)) offenders.push(path.relative(appRoot, file));
      }
    }
    expect(offenders).toEqual([]);
  });
});
