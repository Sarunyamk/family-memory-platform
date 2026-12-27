import fs from "node:fs";
import { describe, expect, it } from "vitest";

const source = fs.readFileSync(new URL("./verified-notice.tsx", import.meta.url), "utf8");
const treeSavedNoticeSource = fs.readFileSync(
  new URL("../../features/tree/components/tree-saved-notice.tsx", import.meta.url),
  "utf8",
);
const draftFormSource = fs.readFileSync(
  new URL("../../features/memories/components/memory-draft-metadata-form.tsx", import.meta.url),
  "utf8",
);
const sceneManagerSource = fs.readFileSync(
  new URL("../../features/memories/components/memory-scene-manager.tsx", import.meta.url),
  "utf8",
);
const memberProfilePageSource = fs.readFileSync(
  new URL("../../app/families/[familyId]/members/[memberId]/page.tsx", import.meta.url),
  "utf8",
);
const memberImageManagerSource = fs.readFileSync(
  new URL("../../features/members/components/member-image-manager.tsx", import.meta.url),
  "utf8",
);

describe("VerifiedNotice", () => {
  it("draws the checkmark only after confirmation and stays static under reduced motion", () => {
    expect(source).toContain('role="status"');
    expect(source).toContain('aria-live="polite"');
    expect(source).toContain("useReducedMotion");
    expect(source).toContain("pathLength: 0");
    expect(source).toContain("pathLength: 1");
    expect(source).toContain("reduceMotion ? false");
    expect(source).toContain("duration: reduceMotion ? 0 : MOTION_MOODS.playful.seconds");
    expect(treeSavedNoticeSource).toContain("<VerifiedNotice");
  });

  it("is wired into memory draft save, scene saved notices, and member profile saves", () => {
    expect(draftFormSource).toContain("<VerifiedNotice");
    expect(sceneManagerSource).toContain("<VerifiedNotice");
    expect(memberProfilePageSource).toContain("<VerifiedNotice");
    expect(memberImageManagerSource).toContain("<VerifiedNotice");
  });
});
