import fs from "node:fs";
import { describe, expect, it } from "vitest";

const css = fs.readFileSync(new URL("../../../app/globals.css", import.meta.url), "utf8");
const playerSource = fs.readFileSync(new URL("./memory-scene-player.tsx", import.meta.url), "utf8");
const closingCardSource = fs.readFileSync(
  new URL("./memory-scene-closing-card.tsx", import.meta.url),
  "utf8",
);
const providerSource = fs.readFileSync(
  new URL("./memory-like-provider.tsx", import.meta.url),
  "utf8",
);
const contentSource = fs.readFileSync(
  new URL("../constants/memories-content.ts", import.meta.url),
  "utf8",
);
const pageSource = fs.readFileSync(
  new URL("../../../app/families/[familyId]/memories/[memoryId]/page.tsx", import.meta.url),
  "utf8",
);

describe("scene player closing card", () => {
  it("fades the closing card in with opacity/transform only under motion-safe", () => {
    expect(css).toMatch(
      /@keyframes our-closing-card-in \{\s*from \{\s*opacity: 0;\s*transform: translateY\(8px\);\s*\}\s*to \{\s*opacity: 1;\s*transform: translateY\(0\);\s*\}\s*\}/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.our-closing-card \{\s*animation: our-closing-card-in 300ms cubic-bezier\(0\.2, 0\.8, 0\.2, 1\) both;\s*\}\s*\}/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.our-closing-card \{\s*animation: none;\s*opacity: 1;\s*transform: none;\s*\}\s*\}/,
    );
    const cssBlock = css.slice(
      css.indexOf("/* Scene player closing card */"),
      css.indexOf("/* Polaroid arrival for committed member profile images */"),
    );
    expect(cssBlock).not.toContain("blur(");
    expect(cssBlock).not.toContain("animation-delay");
    expect(cssBlock).not.toContain("display: none");
  });

  it("shows the closing card on the last scene with back-to-list and shared Like actions", () => {
    expect(contentSource).toContain('playerClosingTitle: "จบความทรงจำ"');
    expect(closingCardSource).toContain("MEMORIES_CONTENT.playerClosingTitle");
    expect(closingCardSource).toContain("MEMORIES_CONTENT.backToMemories");
    expect(closingCardSource).toContain("`/families/${familyId}/memories`");
    expect(closingCardSource).toContain("<MemoryLikeChip");
    expect(closingCardSource).toContain('control.toggleLike("closing")');
    expect(closingCardSource).toContain("our-closing-card");
    expect(closingCardSource).toContain("our-notice-reveal");
    expect(playerSource).toContain("player.isLast ? <MemorySceneClosingCard");
    expect(providerSource).toContain("MemoryLikeContext.Provider");
    expect(pageSource).toContain("<MemoryLikeProvider");
    expect(pageSource).toContain("<MemoryLikeControl />");
  });
});
