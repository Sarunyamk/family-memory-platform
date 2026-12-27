import fs from "node:fs";
import { describe, expect, it } from "vitest";

const css = fs.readFileSync(new URL("../../../app/globals.css", import.meta.url), "utf8");
const experienceSource = fs.readFileSync(
  new URL("./member-profile-book-experience.tsx", import.meta.url),
  "utf8",
);
const headerCardSource = fs.readFileSync(
  new URL("./member-profile-header-card.tsx", import.meta.url),
  "utf8",
);
const overviewSource = fs.readFileSync(
  new URL("./member-profile-overview.tsx", import.meta.url),
  "utf8",
);
const pageSource = fs.readFileSync(
  new URL("../../../app/families/[familyId]/members/[memberId]/page.tsx", import.meta.url),
  "utf8",
);
const readerSource = fs.readFileSync(
  new URL("./member-life-book-reader.tsx", import.meta.url),
  "utf8",
);
const triggerSource = fs.readFileSync(
  new URL("./member-life-book-open-trigger.tsx", import.meta.url),
  "utf8",
);
const hookSource = fs.readFileSync(
  new URL("../hooks/use-member-profile-book-handoff.ts", import.meta.url),
  "utf8",
);
const readerHookSource = fs.readFileSync(
  new URL("../hooks/use-member-life-book-reader.ts", import.meta.url),
  "utf8",
);

describe("Life Comes Alive: member card → Life Book cover handoff", () => {
  it("styles the fixed handoff overlay above the shell with reduced-motion static fallback", () => {
    const block = css.slice(
      css.indexOf("/* Member profile → Life Book handoff (M3.4) */"),
      css.indexOf(
        "/* Site-wide ambient layer (paused offscreen/hidden, disabled under reduced motion) */",
      ),
    );
    expect(block).toMatch(
      /\.our-book-handoff \{[\s\S]*position: fixed;[\s\S]*top: 0;[\s\S]*left: 0;[\s\S]*z-index: 50;/,
    );
    expect(block).toContain("pointer-events: none;");
    expect(block).toContain("transform-origin: top left;");
    expect(block).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.our-book-handoff \{\s*display: none;/,
    );
    expect(block).not.toContain("blur(");
    expect(block).not.toContain("animation-delay");
  });

  it("wires the header CTA, overlay flight, reader open registration, and instant fallbacks", () => {
    expect(experienceSource).toContain("MemberProfileBookContext.Provider value={controller}");
    expect(experienceSource).toContain("useMemberProfileBookHandoff({");
    expect(experienceSource).toContain('data-book-handoff-overlay="true"');
    expect(experienceSource).toContain('aria-hidden="true"');
    expect(experienceSource).toContain("our-book-handoff our-life-book-cover-surface");
    expect(experienceSource).toContain("MEMBER_LIFE_BOOK_CONTENT.readerCoverEyebrow");

    expect(headerCardSource).toContain("hasLifeBook = false");
    expect(headerCardSource).toContain("hasLifeBook ? <MemberLifeBookOpenTrigger /> : null");
    expect(overviewSource).toContain("hasLifeBook={hasLifeBook}");
    expect(pageSource).toContain("hasLifeBook={memories.length > 0}");

    expect(triggerSource).toContain('const LIFE_BOOK_ANCHOR_HREF = "#member-life-book-heading";');
    expect(triggerSource).toContain("useContext(MemberProfileBookContext)");
    expect(triggerSource).toContain('closest("[data-card-to-book-target]")');
    expect(triggerSource).toContain("controller.requestLifeBookOpen");
    expect(triggerSource).toContain("event.preventDefault()");

    expect(readerSource).toContain(
      "useMemberLifeBookReader(memories.length, Boolean(reduceMotion))",
    );
    expect(readerHookSource).toContain("useContext(MemberProfileBookContext)");
    expect(readerHookSource).toContain("bookHandoff.registerLifeBookOpen(openBook)");
    expect(readerHookSource).toContain("bookHandoff.registerLifeBookOpen(null)");
    expect(readerHookSource).toContain("const openBook = useCallback((): void => {");
    expect(readerHookSource).toContain("}, []);");

    expect(hookSource).toContain("useMemberProfileBookHandoff");
    expect(hookSource).toContain("registerLifeBookOpen");
    expect(hookSource).toContain("openHandlerRef.current");
    expect(hookSource).toContain('scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth"');
    expect(hookSource).toContain("window.requestAnimationFrame(tick)");
    expect(hookSource).toContain("window.cancelAnimationFrame(frameId)");
    expect(hookSource).toContain("focus({ preventScroll: true })");
    expect(hookSource).toContain("buildBookHandoffFrame({");
    expect(hookSource).toContain("clampBookHandoffProgress(elapsed)");
    expect(hookSource).toContain("resolveBookHandoffMode({");
    expect(hookSource).toContain("BOOK_HANDOFF_SCROLL_SETTLE_MAX_MS");
    expect(hookSource).toContain("window.scrollY");
  });
});
