import fs from "node:fs";
import { describe, expect, it } from "vitest";

const css = fs.readFileSync(new URL("../../../app/globals.css", import.meta.url), "utf8");
const peekSource = fs.readFileSync(new URL("./memory-mascot-peek.tsx", import.meta.url), "utf8");
const explorerSource = fs.readFileSync(new URL("./memories-explorer.tsx", import.meta.url), "utf8");
const detailPageSource = fs.readFileSync(
  new URL("../../../app/families/[familyId]/memories/[memoryId]/page.tsx", import.meta.url),
  "utf8",
);
const closingCardSource = fs.readFileSync(
  new URL("./memory-scene-closing-card.tsx", import.meta.url),
  "utf8",
);
const lifecycleSource = fs.readFileSync(
  new URL("./memory-lifecycle-actions.tsx", import.meta.url),
  "utf8",
);

describe("memory empty-state mascot peek", () => {
  it("peeks in with opacity/translate only under motion-safe and stays static when reduced", () => {
    expect(css).toMatch(
      /@keyframes our-mascot-peek-in \{\s*from \{\s*opacity: 0;\s*transform: translateY\(22px\);\s*\}\s*to \{\s*opacity: 1;\s*transform: translateY\(0\);\s*\}\s*\}/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.our-mascot-peek \{\s*animation: our-mascot-peek-in 420ms cubic-bezier\(0\.2, 0\.8, 0\.2, 1\) both;\s*\}\s*\}/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.our-mascot-peek \{\s*animation: none;\s*opacity: 1;\s*transform: none;\s*\}\s*\}/,
    );
    const block = css.slice(
      css.indexOf("/* Memory empty-state mascot peek */"),
      css.indexOf("/* Mascot State Machine micro-kernels */"),
    );
    expect(block).not.toContain("blur(");
    expect(block).not.toContain("display: none");
    expect(block).not.toContain("animation-delay");
  });

  it("wires the empty mascot into Memories list and detail empty states without duplicating memoryFound", () => {
    expect(peekSource).toContain("<AtteeMascot");
    expect(peekSource).toContain('state="empty"');
    expect(peekSource).toContain('data-memory-mascot-peek="empty"');
    expect(peekSource).toContain("our-mascot-peek");
    expect(peekSource).not.toContain("memoryFound");
    expect(explorerSource).toContain("illustration={<MemoryMascotPeek />}");
    expect(explorerSource).toContain('state="error"');
    expect(detailPageSource).toContain("illustration={<MemoryMascotPeek />}");
    expect(closingCardSource).not.toContain("AtteeMascot");
    expect(closingCardSource).not.toContain("MemoryMascotPeek");
    expect(lifecycleSource).toContain('state="memoryFound"');
  });
});
