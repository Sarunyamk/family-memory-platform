import fs from "node:fs";
import { describe, expect, it } from "vitest";

const css = fs.readFileSync(new URL("../../../app/globals.css", import.meta.url), "utf8");
const pageSource = fs.readFileSync(
  new URL("../../../app/families/[familyId]/memories/[memoryId]/page.tsx", import.meta.url),
  "utf8",
);
const fanSource = fs.readFileSync(new URL("./memory-scene-album-fan.tsx", import.meta.url), "utf8");

describe("Memory scene album fan spread / pull-out", () => {
  it("spreads cards in with a bounded motion-safe animation and static reduced fallback", () => {
    expect(css).toMatch(
      /@keyframes our-scene-fan-open \{\s*from \{\s*opacity: 0;\s*transform: translate\(-50%, -50%\) translate\(0px, 26px\) rotate\(0deg\) scale\(0\.9\);\s*\}\s*to \{\s*opacity: 1;\s*transform: var\(--scene-fan-transform\);\s*\}\s*\}/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.our-scene-fan-card \{\s*animation: our-scene-fan-open 420ms cubic-bezier\(0\.2, 0\.8, 0\.2, 1\) backwards;\s*\}\s*\}/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.our-scene-fan-card \{\s*animation: none;\s*transition: none;\s*\}\s*\}/,
    );
    expect(css).toContain("transform: var(--scene-fan-transform)");
    expect(css).toContain("z-index: var(--scene-fan-z)");
    const block = css.slice(
      css.indexOf("/* Memory scene fan spread / pull-out album */"),
      css.indexOf("/* Memory empty-state mascot peek */"),
    );
    expect(block).not.toContain("blur(");
    expect(block).not.toContain("display: none");
    expect(block).not.toContain("animation-delay");
  });

  it("wires an open button, keyboard/touch card buttons, pull-out caption, and keeps the list", () => {
    expect(pageSource).toContain("MemorySceneAlbumFan");
    expect(pageSource).toContain(
      "<MemorySceneAlbumFan familyId={familyId} scenes={display.scenes} />",
    );
    expect(pageSource).toContain('<ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">');
    expect(fanSource).toContain("useState(false)");
    expect(fanSource).toContain("aria-expanded={open}");
    expect(fanSource).toContain("MEMORIES_CONTENT.sceneFanOpen");
    expect(fanSource).toContain("MEMORIES_CONTENT.sceneFanClose");
    expect(fanSource).toContain("aria-pressed={selected}");
    expect(fanSource).toContain('<span className="sr-only">');
    expect(fanSource).toContain("MEMORIES_CONTENT.sceneFanPickLabel");
    expect(fanSource).toContain("data-scene-fan-card={sceneNumber}");
    expect(fanSource).toContain('data-scene-fan-selected={selected ? "true" : "false"}');
    expect(fanSource).toContain('role="status"');
    expect(fanSource).toContain('aria-live="polite"');
    expect(fanSource).toContain("buildSceneFanStyle(index, scenes.length, selected)");
    expect(fanSource).toContain("focus-visible:outline-2");
    expect(fanSource).toContain('alt=""');
    expect(fanSource).not.toContain("MEMORIES_CONTENT.coverPlaceholder");
    expect(fanSource).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(fanSource).not.toContain("<img");
    expect(fanSource).not.toMatch(/https?:\/\//);
  });
});
