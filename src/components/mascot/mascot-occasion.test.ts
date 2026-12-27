import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveMascotOccasion } from "./mascot-occasion";

const mascotSource = fs.readFileSync(new URL("./attee-mascot.tsx", import.meta.url), "utf8");
const overlaySource = fs.readFileSync(
  new URL("./attee-mascot-occasion-overlay.tsx", import.meta.url),
  "utf8",
);
const hookSource = fs.readFileSync(new URL("./use-mascot-occasion.ts", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");

function localDate(year: number, month: number, day: number, hour = 12, minute = 0): Date {
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

describe("mascot occasion variants", () => {
  it("chooses New Year and Songkran windows by local date with festival priority", () => {
    expect(resolveMascotOccasion(localDate(2026, 12, 25))).toBe("new_year");
    expect(resolveMascotOccasion(localDate(2027, 1, 5, 23))).toBe("new_year");
    expect(resolveMascotOccasion(localDate(2026, 12, 24))).toBeNull();
    expect(resolveMascotOccasion(localDate(2027, 1, 6))).toBeNull();
    expect(resolveMascotOccasion(localDate(2026, 4, 13))).toBe("songkran");
    expect(resolveMascotOccasion(localDate(2026, 4, 15, 22, 30))).toBe("songkran");
    expect(resolveMascotOccasion(localDate(2026, 4, 12))).toBeNull();
    expect(resolveMascotOccasion(localDate(2026, 4, 16))).toBeNull();
  });

  it("matches Loy Krathong dates and the 22:00-05:00 local pajama window", () => {
    expect(resolveMascotOccasion(localDate(2026, 11, 24))).toBe("loy_krathong");
    expect(resolveMascotOccasion(localDate(2027, 11, 13, 23))).toBe("loy_krathong");
    expect(resolveMascotOccasion(localDate(2028, 11, 1))).toBe("loy_krathong");
    expect(resolveMascotOccasion(localDate(2026, 11, 23))).toBeNull();
    expect(resolveMascotOccasion(localDate(2035, 11, 1))).toBeNull();
    expect(resolveMascotOccasion(localDate(2026, 7, 15, 21, 59))).toBeNull();
    expect(resolveMascotOccasion(localDate(2026, 7, 15, 22, 0))).toBe("night");
    expect(resolveMascotOccasion(localDate(2026, 7, 16, 4, 59))).toBe("night");
    expect(resolveMascotOccasion(localDate(2026, 7, 16, 5, 0))).toBeNull();
  });

  it("renders inline static SVG variants with local palette tokens and no external assets", () => {
    expect(mascotSource).toContain("useMascotOccasion(active)");
    expect(mascotSource).toContain("data-mascot-occasion={occasion ?? undefined}");
    expect(mascotSource).toContain("<AtteeMascotOccasionOverlay occasion={occasion} />");
    expect(hookSource).toContain("resolveMascotOccasion(new Date())");
    expect(hookSource).toContain("clearInterval");
    expect(hookSource).toContain('addEventListener("visibilitychange"');
    expect(overlaySource).toContain("data-mascot-occasion-layer={occasion}");
    for (const occasion of ["new_year", "songkran", "loy_krathong", "night"]) {
      expect(overlaySource).toContain(occasion);
    }
    expect(overlaySource).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(overlaySource).not.toContain("<img");
    expect(overlaySource).not.toContain("<image");
    expect(overlaySource).not.toContain("url(");
    expect(overlaySource).not.toMatch(/https?:\/\//);
    expect(overlaySource).not.toContain("style=");
    expect(css).toContain("--or-attee-pajama:");
    expect(css).toContain('[data-mascot-occasion="night"]');
    expect(css).not.toContain("@keyframes att-e-occasion");
  });
});
