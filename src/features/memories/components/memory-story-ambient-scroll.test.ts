import fs from "node:fs";
import { describe, expect, it } from "vitest";

const css = fs.readFileSync(new URL("../../../app/globals.css", import.meta.url), "utf8");
const source = fs.readFileSync(
  new URL("./memory-story-ambient-scroll.tsx", import.meta.url),
  "utf8",
);
const pageSource = fs.readFileSync(
  new URL("../../../app/families/[familyId]/memories/[memoryId]/page.tsx", import.meta.url),
  "utf8",
);
const editorSources = [
  new URL("./memory-draft-metadata-form.tsx", import.meta.url),
  new URL("./memory-scene-manager.tsx", import.meta.url),
  new URL("./memory-create-form.tsx", import.meta.url),
].map((url) => fs.readFileSync(url, "utf8"));

describe("Memory story reader ambient / scroll", () => {
  it("drifts motes and links scroll progress only under motion-safe, with static reduced fallback", () => {
    expect(css).toMatch(
      /@keyframes our-story-mote-drift \{\s*from \{\s*transform: translate3d\(0, 0, 0\) rotate\(var\(--story-mote-rotate, 0deg\)\);\s*\}\s*to \{\s*transform: translate3d\(var\(--story-drift-x, 12px\), var\(--story-drift-y, 18px\), 0\)\s*rotate\(calc\(var\(--story-mote-rotate, 0deg\) \+ 16deg\)\);\s*\}\s*\}/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.our-story-mote \{\s*animation: our-story-mote-drift var\(--story-mote-duration, 14s\) ease-in-out infinite alternate;\s*\}\s*\}/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.our-story-progress \{\s*opacity: 0;\s*transform: none !important;\s*\}\s*\.our-story-mote \{\s*animation: none;\s*\}\s*\}/,
    );
    expect(css).toContain('.our-story-ambient[data-ambient-paused="true"] .our-story-mote');
    expect(css).toContain("pointer-events: none;");
    const block = css.slice(
      css.indexOf("/* Memory story reader ambient layer + scroll progress */"),
      css.indexOf("/* Member Life Book reader (page curl / cover closing) */"),
    );
    expect(block).not.toContain("blur(");
    expect(block).not.toContain("display: none");
    expect(block).not.toContain("animation-delay");
  });

  it("mounts only on read-only Memory story pages and never in forms/editors", () => {
    expect(source).toContain("useScroll()");
    expect(source).toContain("useTransform(scrollYProgress");
    expect(source).toContain("useReducedMotion()");
    expect(source).toContain("useAmbientActive<HTMLDivElement>()");
    expect(source).toContain('aria-hidden="true"');
    expect(source).toContain('data-memory-story-ambient="true"');
    expect(source).toContain('data-story-progress="true"');
    expect(source).toContain('data-story-ambient-layer="far"');
    expect(source).toContain('data-story-ambient-layer="near"');
    expect(source).toContain("reduceMotion ? undefined : { scaleX: scrollYProgress }");
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/https?:\/\//);

    expect(pageSource).toContain("const storyReaderMode = !display.isDraftOnly;");
    expect(pageSource).toContain("{storyReaderMode ? <MemoryStoryAmbientScroll /> : null}");
    for (const editorSource of editorSources) {
      expect(editorSource).not.toContain("MemoryStoryAmbientScroll");
    }
  });
});
