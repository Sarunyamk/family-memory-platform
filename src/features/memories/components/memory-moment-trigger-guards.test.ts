import fs from "node:fs";
import { describe, expect, it } from "vitest";

const read = (relativePath: string) =>
  fs.readFileSync(new URL(relativePath, import.meta.url), "utf8");

const birthdaySource = read("../../members/components/member-birthday-celebration.tsx");
const firstSproutSource = read("./memory-first-sprout.tsx");
const welcomeSource = read("../../families/components/family-welcome-back.tsx");
const anniversarySource = read("./memory-anniversary-note.tsx");
const remembranceSource = read("./memory-remembrance-fade.tsx");
const playerSource = read("./memory-scene-player.tsx");
const memoryPageSource = read("../../../app/families/[familyId]/memories/[memoryId]/page.tsx");
const lifeBookReaderSource = read("../../members/components/member-life-book-reader.tsx");
const shelfOverlaySource = read("../../members/components/life-book-shelf-overlay.tsx");
const shelfSource = read("../../members/components/life-book-shelf.tsx");
const css = read("../../../app/globals.css");

describe("M6.3/M6.4 trigger wiring and M6.6 polish", () => {
  it("marks birthday and first-memory one-shots per day/memory with server-confirmed props", () => {
    expect(birthdaySource).toContain("claimOneShotStorage");
    expect(birthdaySource).toContain("data-birthday-mode={mode}");
    expect(birthdaySource).toContain('state="birthday"');
    expect(birthdaySource).toContain("MEMBER_CELEBRATION_CONTENT");
    expect(firstSproutSource).toContain(
      "isFirstPublished ? claimOneShotStorage(storageKey) : false",
    );
    expect(firstSproutSource).toContain('state="memoryFound"');
    expect(firstSproutSource).toContain('data-first-memory-sprout="true"');
    expect(memoryPageSource).toContain(
      'display.status === "published" && data.publishedMemoryCount === 1',
    );
  });

  it("wires welcome-back, anniversary, remembrance and old-photo reveal on existing surfaces", () => {
    expect(welcomeSource).toContain("shouldShowWelcomeBack");
    expect(welcomeSource).toContain('state="welcome"');
    expect(welcomeSource).toContain('data-welcome-back="true"');
    expect(anniversarySource).toContain("data-memory-anniversary={String(years)}");
    expect(remembranceSource).toContain('data-memory-remembrance="true"');
    expect(playerSource).toContain('data-old-photo-reveal={oldPhotoReveal ? "true" : undefined}');
    expect(memoryPageSource).toContain("resolveMemoryAnniversaryYears");
    expect(memoryPageSource).toContain("isOldMemoryPhoto");
    expect(memoryPageSource).toContain("remembranceNames");
  });

  it("adds final-page notes to both Life Book readers and mascot empty polish on the shelf", () => {
    expect(lifeBookReaderSource).toContain('data-life-book-final-note="true"');
    expect(shelfOverlaySource).toContain('data-shelf-final-note="true"');
    expect(shelfSource).toContain('<AtteeMascot size="md" state="empty" className="mx-auto" />');
  });

  it("keeps reduced-motion static fallbacks for all new trigger animations", () => {
    const reducedBlock = css.slice(css.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reducedBlock).toContain(".our-birthday-confetti");
    expect(reducedBlock).toContain("display: none;");
    expect(reducedBlock).toContain(".our-old-photo-reveal");
    expect(reducedBlock).toContain("animation: none !important;");
    expect(reducedBlock).toContain(".our-memory-anniversary__icon");
    expect(reducedBlock).toContain(".our-first-memory-sprout__art *");
  });
});
