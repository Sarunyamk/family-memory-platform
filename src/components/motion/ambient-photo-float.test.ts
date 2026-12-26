import fs from "node:fs";
import { describe, expect, it } from "vitest";

const source = fs.readFileSync(new URL("./ambient-photo-float.tsx", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");

describe("AmbientPhotoFloat", () => {
  it("pauses offscreen/hidden via ambient visibility and exposes stagger variants", () => {
    expect(source).toContain("useAmbientActive");
    expect(source).toContain("data-ambient-paused");
    expect(source).toContain("ambient-photo-float--1");
    expect(source).toContain("ambient-photo-float--3");
  });

  it("animates only under motion-safe media and resets under reduced motion", () => {
    expect(css).toContain("@keyframes ambient-photo-float");
    expect(css).toContain('.ambient-photo-float[data-ambient-paused="true"]');
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.ambient-photo-float\s*\{\s*animation: none;\s*transform: none;/,
    );
  });
});
