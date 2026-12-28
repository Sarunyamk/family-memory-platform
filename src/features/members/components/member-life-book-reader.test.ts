import fs from "node:fs";
import { describe, expect, it } from "vitest";

const css = fs.readFileSync(new URL("../../../app/globals.css", import.meta.url), "utf8");
const readerSource = fs.readFileSync(
  new URL("./member-life-book-reader.tsx", import.meta.url),
  "utf8",
);
const sectionSource = fs.readFileSync(
  new URL("./member-life-book-section.tsx", import.meta.url),
  "utf8",
);
const pageSource = fs.readFileSync(
  new URL("../../../app/families/[familyId]/members/[memberId]/page.tsx", import.meta.url),
  "utf8",
);
const hookSource = fs.readFileSync(
  new URL("../hooks/use-member-life-book-reader.ts", import.meta.url),
  "utf8",
);

describe("Member Life Book reader page curl / cover closing", () => {
  it("curls pages and flips the cover with CSS 3D, with reduced motion static", () => {
    expect(css).toMatch(
      /@keyframes our-life-book-page-next \{\s*from \{\s*opacity: 0\.55;\s*transform: rotateY\(26deg\) translateX\(12px\);\s*\}\s*to \{\s*opacity: 1;\s*transform: rotateY\(0deg\) translateX\(0\);\s*\}\s*\}/,
    );
    expect(css).toMatch(
      /@keyframes our-life-book-page-prev \{\s*from \{\s*opacity: 0\.55;\s*transform: rotateY\(-22deg\) translateX\(-10px\);\s*\}\s*to \{\s*opacity: 1;\s*transform: rotateY\(0deg\) translateX\(0\);\s*\}\s*\}/,
    );
    expect(css).toContain("@keyframes our-life-book-curl-shadow");
    expect(css).toMatch(
      /\.our-life-book-cover \{[\s\S]*?transform: rotateY\(0deg\);[\s\S]*?transition: transform 460ms cubic-bezier\(0\.2, 0\.8, 0\.2, 1\);/,
    );
    expect(css).toContain('.our-life-book[data-life-book-open="true"] .our-life-book-cover');
    expect(css).toContain("transform: rotateY(-108deg);");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.our-life-book-page--next \{\s*animation: our-life-book-page-next 460ms cubic-bezier\(0\.2, 0\.8, 0\.2, 1\) both;/,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.our-life-book-cover \{\s*transition: none;/,
    );
    const block = css.slice(
      css.indexOf("/* Member Life Book reader (page curl / cover closing) */"),
      css.indexOf("/* Memory scene fan spread / pull-out album */"),
    );
    expect(block).not.toContain("blur(");
    expect(block).not.toContain("animation-delay");
    expect(block).not.toContain("display: none");
    expect(block).toContain(".our-life-book-spread");
    expect(block).toContain("grid-template-columns: repeat(2, minmax(0, 1fr));");
    expect(block).toContain(".our-life-book-gutter");
    expect(block).toContain(".our-life-book-ribbon");
    expect(block).toContain(".our-life-book-spine");
    expect(block).toContain(".our-life-book-cover-border");
    expect(block).toContain(".our-life-book-plate");
  });

  it("wires real reader buttons, page links, the existing card list, and reduced-motion close", () => {
    expect(sectionSource).toContain("memberName={memberName}");
    expect(sectionSource).toContain("<MemberLifeBookReader");
    expect(sectionSource).toContain('<ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">');
    expect(pageSource).toContain("memberName={profile.nickname}");
    expect(readerSource).toContain("memberName?: string;");
    expect(readerSource).toContain(
      "useMemberLifeBookReader(memories.length, Boolean(reduceMotion))",
    );
    expect(readerSource).toContain("aria-expanded={reader.open}");
    expect(readerSource).toContain("reader.open ? reader.closeBook : reader.openBook");
    expect(readerSource).toContain('data-life-book-open={reader.coverOpen ? "true" : "false"}');
    expect(readerSource).toContain('data-life-book-page="true"');
    expect(readerSource).toContain('data-life-book-turn={reader.turnDirection ?? "idle"}');
    expect(readerSource).toContain('data-life-book-spread="true"');
    expect(readerSource).toContain('data-life-book-left="true"');
    expect(readerSource).toContain('data-life-book-right="true"');
    expect(readerSource).toContain(
      'data-life-book-cover-frame={memory.coverMediaId ? "true" : "false"}',
    );
    expect(readerSource).toContain("<MediaImage");
    expect(readerSource).toContain("coverMediaId");
    expect(readerSource).toContain("our-life-book-ribbon");
    expect(readerSource).toContain("our-life-book-gutter");
    expect(readerSource).toContain("readerCoverTagline");
    expect(readerSource).toContain("our-life-book-page--next");
    expect(readerSource).toContain("our-life-book-page--prev");
    expect(readerSource).toContain('role="status"');
    expect(readerSource).toContain('aria-live="polite"');
    expect(readerSource).toContain("href={`/families/${familyId}/memories/${memory.memoryId}`}");
    expect(readerSource).toContain("disabled={reader.isFirst || reader.closing}");
    expect(readerSource).toContain("disabled={reader.isLast || reader.closing}");
    expect(hookSource).toContain("LIFE_BOOK_COVER_CLOSE_MS = 460");
    expect(hookSource).toContain("window.setTimeout");
    expect(hookSource).toContain("window.clearTimeout");
    expect(hookSource).toContain("if (reduceMotion)");
    expect(hookSource).toContain("resolveLifeBookTurnDirection(safeIndex, nextIndex)");
  });
});
