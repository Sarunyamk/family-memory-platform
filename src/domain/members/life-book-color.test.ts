import { describe, expect, it } from "vitest";
import {
  isValidLifeBookColorInput,
  normalizeLifeBookColor,
  relativeLuminanceForLifeBookColor,
  resolveLifeBookTextTone,
} from "./life-book-color";

describe("life book color helpers", () => {
  it("normalizes #RRGGBB input to canonical lowercase hex", () => {
    expect(normalizeLifeBookColor("#A1B2C3")).toBe("#a1b2c3");
    expect(normalizeLifeBookColor(" a1b2c3 ")).toBe("#a1b2c3");
    expect(normalizeLifeBookColor("#000000")).toBe("#000000");
    expect(normalizeLifeBookColor("")).toBeNull();
    expect(normalizeLifeBookColor(null)).toBeNull();
    expect(normalizeLifeBookColor("#abc")).toBeNull();
    expect(normalizeLifeBookColor("rgb(1,2,3)")).toBeNull();
    expect(normalizeLifeBookColor("#12345g")).toBeNull();
    expect(normalizeLifeBookColor("#1234567")).toBeNull();
  });

  it("validates user-entered input with or without a leading hash", () => {
    expect(isValidLifeBookColorInput("#ffffff")).toBe(true);
    expect(isValidLifeBookColorInput("FFEEDD")).toBe(true);
    expect(isValidLifeBookColorInput("  #123abc ")).toBe(true);
    expect(isValidLifeBookColorInput("#12")).toBe(false);
    expect(isValidLifeBookColorInput("blue")).toBe(false);
  });

  it("computes WCAG relative luminance for valid colors", () => {
    expect(relativeLuminanceForLifeBookColor("#ffffff")).toBeCloseTo(1, 5);
    expect(relativeLuminanceForLifeBookColor("#000000")).toBeCloseTo(0, 5);
    expect(relativeLuminanceForLifeBookColor("bad")).toBeNull();
    const mid = relativeLuminanceForLifeBookColor("#808080");
    expect(mid).not.toBeNull();
    expect(mid ?? 0).toBeGreaterThan(0.2);
    expect(mid ?? 1).toBeLessThan(0.25);
  });

  it("chooses dark text on light backgrounds and light text on dark backgrounds", () => {
    expect(resolveLifeBookTextTone("#ffffff")).toBe("dark");
    expect(resolveLifeBookTextTone("#f0e4cc")).toBe("dark");
    expect(resolveLifeBookTextTone("#000000")).toBe("light");
    expect(resolveLifeBookTextTone("#223a30")).toBe("light");
    expect(resolveLifeBookTextTone("#8c4b3b")).toBe("light");
    expect(resolveLifeBookTextTone("not-a-color")).toBeNull();
  });
});
