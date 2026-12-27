import fs from "node:fs";
import { describe, expect, it } from "vitest";

const scrollRevealSource = fs.readFileSync(
  new URL("../../../components/motion/scroll-reveal.tsx", import.meta.url),
  "utf8",
);
const css = fs.readFileSync(new URL("../../../app/globals.css", import.meta.url), "utf8");
const pageSource = fs.readFileSync(
  new URL("../../../app/families/[familyId]/memories/[memoryId]/page.tsx", import.meta.url),
  "utf8",
);
const editorSources = [
  new URL("./memory-draft-metadata-form.tsx", import.meta.url),
  new URL("./memory-scene-manager.tsx", import.meta.url),
  new URL("./memory-lifecycle-actions.tsx", import.meta.url),
  new URL("./memory-tag-actions.tsx", import.meta.url),
].map((url) => fs.readFileSync(url, "utf8"));

describe("memory detail scroll reveal", () => {
  it("reveals once with motion/opacity only and stays static under reduced motion", () => {
    expect(scrollRevealSource).toContain("useReducedMotion");
    expect(scrollRevealSource).toContain('data-scroll-reveal="true"');
    expect(scrollRevealSource).toContain("viewport={{ once: true, amount: 0.2 }}");
    expect(scrollRevealSource).toContain("initial={reduceMotion ? false : { opacity: 0, y: 18 }}");
    expect(scrollRevealSource).toContain("whileInView={{ opacity: 1, y: 0 }}");
    expect(scrollRevealSource).toContain(
      "duration: reduceMotion ? 0 : MOTION_LEVELS.signature.seconds",
    );
    expect(scrollRevealSource).not.toContain("blur(");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\[data-scroll-reveal="true"\] \{\s*opacity: 1 !important;\s*transform: none !important;\s*\}\s*\}/,
    );
  });

  it("wraps only read-only header, player, and scenes on the memory detail page", () => {
    expect(pageSource).toContain(
      'import { ScrollReveal } from "@/components/motion/scroll-reveal"',
    );
    const blocks = [...pageSource.matchAll(/<ScrollReveal[^>]*>([\s\S]*?)<\/ScrollReveal>/g)].map(
      (match) => match[1] ?? "",
    );
    expect(blocks).toHaveLength(4);
    expect(blocks.some((block) => block.includes("<header"))).toBe(true);
    expect(blocks.some((block) => block.includes("<MemoryScenePlayer"))).toBe(true);
    expect(blocks.some((block) => block.includes("<EmptyState"))).toBe(true);
    expect(blocks.some((block) => block.includes("<ol"))).toBe(true);
    for (const block of blocks) {
      expect(block).not.toContain("MemoryDraftMetadataForm");
      expect(block).not.toContain("MemorySceneManager");
      expect(block).not.toContain("MemoryLifecycleActions");
      expect(block).not.toContain("MemoryLikeControl");
      expect(block).not.toContain("MemoryTagActions");
    }
    for (const source of editorSources) {
      expect(source).not.toContain("ScrollReveal");
    }
  });
});
